"""Alternative voice for voice.py (references/voice-and-captions.md §Providers). It returns (mp3 bytes, words) where
words = [{text, start, end}] has exactly one entry per whitespace token of the text sent, in the script's spelling, so
voice.py maps them to beats the same way as for ElevenLabs.

  edge    Microsoft Edge's online neural voices through the `edge-tts` package (python3 -m pip install edge-tts).
          Free, no account, no character limit; real per-word timings (WordBoundary). Unofficial route: it can change
          or stop without notice, and its terms for commercial use are unclear.
  sarvam  Sarvam AI Bulbul (api.sarvam.ai, SARVAM_API_KEY in YT_VIDEOS/.env): Indian English and Tamil voices, paid per
          character from prepaid credits (₹100 free on signup). One request takes up to 2,500 characters, so longer text is
          split at sentence ends and joined. The TTS gives no timings: the audio is cut at pauses into pieces under 30 s
          and Sarvam speech-to-text (saaras:v4, word timestamps) times every word, then align_to_script maps them back.
(Google Cloud TTS was tried and dropped on 2026-11-28: it needs a billing account even for its free tier.)
"""
from __future__ import annotations

import asyncio
import base64
import json
import os
import re
import subprocess
import tempfile
import urllib.error
import urllib.request
import uuid
from difflib import SequenceMatcher
from pathlib import Path

from common import die, norm_word


# ---------------------------------------------------------------- word timing helpers
def align_to_script(tokens: list[str], heard: list[tuple[str, float, float]], t0: float, t1: float) -> list[dict]:
    """Give every script token the time of the heard word it matches; unmatched runs share the time between their
    matched neighbours by length (numbers or symbols the engine reads differently)."""
    a = [norm_word(w) for w in tokens]
    b = [norm_word(h[0]) for h in heard]
    times: list[tuple[float, float] | None] = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    i = 0
    while i < len(a):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(a) and times[j] is None:
            j += 1
        lo = times[i - 1][1] if i > 0 else t0
        hi = times[j][0] if j < len(a) else t1
        if hi <= lo:
            hi = lo + 0.05 * (j - i)
        L = [max(1, len(a[k])) for k in range(i, j)]
        tot, c = sum(L), lo
        for k, n in zip(range(i, j), L):
            d = (hi - lo) * n / tot
            times[k] = (c, c + d * 0.9)
            c += d
        i = j
    return [{"text": w, "start": round(s, 3), "end": round(e, 3)} for w, (s, e) in zip(tokens, times)]


# ---------------------------------------------------------------- edge
def _edge():
    try:
        import edge_tts  # noqa: PLC0415
    except ImportError:
        die("the edge voice needs the edge-tts package: python3 -m pip install edge-tts")
    return edge_tts


def edge_tts_words(text: str, vc: dict) -> tuple[bytes, list[dict]]:
    edge_tts = _edge()

    async def go():
        c = edge_tts.Communicate(text, vc["voice"], rate=vc.get("rate", "+0%"), pitch=vc.get("pitch", "+0Hz"),
                                 volume=vc.get("volume", "+0%"), boundary="WordBoundary")
        audio, heard = bytearray(), []
        async for ch in c.stream():
            if ch["type"] == "audio":
                audio += ch["data"]
            elif ch["type"] == "WordBoundary":
                heard.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
        return bytes(audio), heard

    err = None
    for _ in range(2):  # one retry: the service drops a connection now and then
        try:
            audio, heard = asyncio.run(go())
            break
        except Exception as e:  # noqa: BLE001
            err = e
    else:
        die(f"edge voice '{vc['voice']}' failed ({type(err).__name__}: {str(err)[:200]}). The 'Multilingual' voices return "
            "no audio; use a plain one (voice.py voices --provider edge), or switch provider (--provider elevenlabs)")
    if not heard:
        die("edge returned audio but no word timings - update edge-tts (python3 -m pip install -U edge-tts)")
    return audio, align_to_script(text.split(), heard, 0.0, heard[-1][2])


def edge_voices(langs=("en", "ta")) -> list[str]:
    edge_tts = _edge()
    vs = asyncio.run(edge_tts.list_voices())
    pre = tuple(f"{l}-" for l in langs)
    return [f"{v['ShortName']}\t{v['Gender']}\t{', '.join(v.get('VoiceTag', {}).get('VoicePersonalities', []))}"
            for v in vs if v["ShortName"].startswith(pre)]


# ---------------------------------------------------------------- sarvam
SARVAM = "https://api.sarvam.ai"
SARVAM_LANG = {"en": "en-IN", "ta": "ta-IN"}


def _sarvam_key() -> str:
    """SARVAM_API_KEY from the environment or YT_VIDEOS/.env (tolerates spaces around '=')."""
    if not os.environ.get("SARVAM_API_KEY"):
        env = Path(__file__).resolve().parents[4] / ".env"
        if env.exists():
            for line in env.read_text().splitlines():
                m = re.match(r"\s*SARVAM_API_KEY\s*=\s*(.+?)\s*$", line)
                if m:
                    os.environ["SARVAM_API_KEY"] = m.group(1).strip("'\"")
    k = os.environ.get("SARVAM_API_KEY")
    if not k:
        die("SARVAM_API_KEY not set - add it to YT_VIDEOS/.env")
    return k


def _sarvam_post(path: str, data: bytes, ctype: str) -> dict:
    err = None
    for _ in range(3):
        req = urllib.request.Request(SARVAM + path, data=data, method="POST",
                                     headers={"api-subscription-key": _sarvam_key(), "Content-Type": ctype})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:500]
            if e.code < 500 and e.code != 429:
                hint = " (out of credits? top up at dashboard.sarvam.ai, or --provider edge)" if e.code in (402, 403) else ""
                die(f"Sarvam {path} -> HTTP {e.code}: {msg}{hint}")
            err = f"HTTP {e.code}: {msg}"
        except (urllib.error.URLError, TimeoutError) as e:
            err = f"{type(e).__name__}: {e}"
    die(f"Sarvam {path} failed 3 times ({err})")


def _sentences(text: str, limit: int) -> list[str]:
    """Split at sentence ends (., ?, !, ।) into pieces of at most `limit` characters."""
    out, cur = [], ""
    for s in re.split(r"(?<=[.!?।])\s+", text.strip()):
        if cur and len(cur) + 1 + len(s) > limit:
            out.append(cur)
            cur = s
        else:
            cur = f"{cur} {s}".strip()
    out += [cur] if cur else []
    if any(len(p) > limit for p in out):
        die(f"a sentence is longer than {limit} characters - Sarvam cannot voice it in one request; split it")
    return out


def _ff(args: list[str]) -> str:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], capture_output=True, text=True)
    if r.returncode:
        die(f"ffmpeg failed: {r.stderr[-400:]}")
    return r.stderr


def _dur(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def _cut_points(wav: Path, dur: float, max_sec: float) -> list[float]:
    """Window edges no longer than max_sec apart, placed in the middle of pauses so no word is cut."""
    log = _ff(["-i", str(wav), "-af", "silencedetect=noise=-35dB:d=0.12", "-f", "null", "-"])
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    mids = [(a + b) / 2 for a, b in zip(st, en)]
    cuts, last = [0.0], 0.0
    while dur - last > max_sec:
        ok = [m for m in mids if last + 2.0 < m <= last + max_sec]
        last = ok[-1] if ok else last + max_sec  # no pause found: hard cut (rare; alignment smooths it)
        cuts.append(last)
    return cuts + [dur]


def _stt_words(wav: Path, lang_code: str) -> list[tuple[str, float, float]]:
    bd = uuid.uuid4().hex
    parts = [f'--{bd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
             for k, v in (("model", "saaras:v4"), ("mode", "transcribe"), ("language_code", lang_code),
                          ("timestamp_granularity", "word"))]
    parts.append(f'--{bd}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'
                 .encode() + wav.read_bytes() + f"\r\n--{bd}--\r\n".encode())
    r = _sarvam_post("/speech-to-text", b"".join(parts), f"multipart/form-data; boundary={bd}")
    return [(w["text"], w["start"], w["end"]) for w in r.get("words") or [] if w.get("start") is not None]


def sarvam_tts_words(text: str, lang: str, vc: dict) -> tuple[bytes, list[dict]]:
    """vc: model, speaker, pace, loudness, temperature, sample_rate, max_chars, stt_window_sec (config voice.sarvam.<lang>)."""
    code = SARVAM_LANG.get(lang) or die(f"sarvam: no language code for '{lang}'")
    sr = int(vc.get("sample_rate", 44100))
    with tempfile.TemporaryDirectory(prefix="sarvam-") as td:
        td = Path(td)
        wavs = []
        for k, piece in enumerate(_sentences(text, int(vc.get("max_chars", 2400)))):
            body = {"text": piece, "language_code": code, "model": vc.get("model", "bulbul:v4-flash"),
                    "speaker": vc["speaker"], "speech_sample_rate": sr, "output_audio_codec": "wav",
                    **{x: vc[x] for x in ("pace", "pitch", "loudness", "temperature", "enable_preprocessing") if x in vc}}
            r = _sarvam_post("/text-to-speech", json.dumps(body).encode(), "application/json")
            if not r.get("audios"):
                die(f"Sarvam TTS returned no audio: {list(r)}")
            for j, a in enumerate(r["audios"]):
                w = td / f"p{k:03d}_{j}.wav"
                w.write_bytes(base64.b64decode(a))
                wavs.append(w)
        full = td / "full.wav"
        if len(wavs) == 1:
            full = wavs[0]
        else:
            (td / "list.txt").write_text("".join(f"file '{w}'\n" for w in wavs))
            _ff(["-y", "-f", "concat", "-safe", "0", "-i", str(td / "list.txt"), "-ac", "1", "-ar", str(sr), str(full)])
        dur = _dur(full)
        heard = []
        cuts = _cut_points(full, dur, float(vc.get("stt_window_sec", 28)))
        for a, b in zip(cuts, cuts[1:]):
            seg = td / f"stt_{a:.2f}.wav"
            _ff(["-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", str(full), "-ac", "1", "-ar", "16000", str(seg)])
            heard += [(t, s + a, e + a) for t, s, e in _stt_words(seg, code)]
        if not heard:
            die("Sarvam speech-to-text found no words in the narration - listen to the take")
        mp3 = td / "vo.mp3"
        _ff(["-y", "-i", str(full), "-ac", "1", "-ar", str(sr), "-b:a", "192k", str(mp3)])
        return mp3.read_bytes(), align_to_script(text.split(), heard, 0.0, dur)


def sarvam_voices() -> list[str]:
    return ["voices are fixed per model (no list endpoint); audition at https://dashboard.sarvam.ai (TTS playground).",
            "bulbul:v4-flash personas are <name>_<lang>_<style>; chosen 2026-12-03 for this channel:",
            "  en  girish_en_documentary  (deep male, ~98 Hz; alternatives sarang_en_narration, shubh_en_narration)",
            "  ta  vijay_ta_narration     (male; alternative gokul_ta_narration)"]
