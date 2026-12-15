"""Narration: one continuous take with per-word timings.

  python3 voice.py render <slug> [--provider sarvam|edge|elevenlabs] [--force]
        → audio/narration.wav (48 kHz mono), audio/words.json (one entry per whitespace token of the narration)
  python3 voice.py sample "<line>" --style epic-myth [--provider sarvam|edge] [--voice <speaker|edge voice> --rate +5%|1.1] --out /path/x.mp3
  python3 voice.py voices            list the English edge voices

sarvam (default): Sarvam AI Bulbul, SARVAM_API_KEY in YT_VIDEOS/.env, prepaid credits. Speaker + pace per style in
      config styles.<style>.voice.sarvam (script.json voice.speaker / voice.pace override). Code shared with the Shorts
      skill (../bilingual-3d-shorts/scripts/tts_providers.py): ≤2,400-char requests split at sentence ends, word timings
      from Sarvam speech-to-text in ≤28 s windows.
edge: Microsoft Edge online voices via edge-tts. Free, no account, no length limit, real WordBoundary timings;
      unofficial route, commercial terms unclear. The *Multilingual* voices return no audio.
elevenlabs: the key in YT_VIDEOS/.env (ELEVENLABS_API_KEY). Free tier ~10k chars/month, non-commercial, needs attribution.
      Long scripts are sent in ≤ voice.elevenlabs_max_chars pieces split at sentence ends.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import json
import os
import re
import tempfile
import urllib.error
import urllib.request
import sys
from difflib import SequenceMatcher
from pathlib import Path

from common import (ROOT, SIBLING, die, ffprobe_duration, load_cfg, load_script, narration, norm_word, project_dir,
                    run, style_cfg, write_json)


# ---------------------------------------------------------------- alignment
def align(tokens: list[str], heard: list[tuple[str, float, float]], t0: float, t1: float) -> list[dict]:
    """Give every script token the time of the heard word it matches; unmatched runs (numbers read out, symbols)
    share the gap between their matched neighbours by length."""
    a = [norm_word(w) for w in tokens]
    b = [norm_word(h[0]) for h in heard]
    times: list = [None] * len(a)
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
        c = lo
        for k, n in zip(range(i, j), L):
            d = (hi - lo) * n / sum(L)
            times[k] = (c, c + d * 0.9)
            c += d
        i = j
    return [{"text": w, "start": round(s, 3), "end": round(e, 3)} for w, (s, e) in zip(tokens, times)]


# ---------------------------------------------------------------- edge
def edge_synth(text: str, vc: dict) -> tuple[bytes, list[dict]]:
    try:
        import edge_tts  # noqa: PLC0415
    except ImportError:
        die("edge voice needs: python3 -m pip install edge-tts")

    async def go():
        c = edge_tts.Communicate(text, vc["voice"], rate=vc.get("rate", "+0%"), pitch=vc.get("pitch", "+0Hz"),
                                 boundary="WordBoundary")
        audio, heard = bytearray(), []
        async for ch in c.stream():
            if ch["type"] == "audio":
                audio += ch["data"]
            elif ch["type"] == "WordBoundary":
                heard.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
        return bytes(audio), heard

    err = None
    for _ in range(3):
        try:
            audio, heard = asyncio.run(go())
            break
        except Exception as e:  # noqa: BLE001  (the service drops connections now and then)
            err = e
    else:
        die(f"edge voice '{vc['voice']}' failed: {type(err).__name__}: {str(err)[:200]}")
    if not heard:
        die("edge returned no word timings - python3 -m pip install -U edge-tts")
    return audio, align(text.split(), heard, 0.0, heard[-1][2])


# ---------------------------------------------------------------- elevenlabs
def _el_key() -> str:
    for envf in (ROOT / ".env",):
        if envf.exists():
            for line in envf.read_text().splitlines():
                m = re.match(r"\s*ELEVENLABS_API_KEY\s*=\s*(.+)\s*$", line)
                if m:
                    os.environ.setdefault("ELEVENLABS_API_KEY", m.group(1).strip().strip('"\''))
    k = os.environ.get("ELEVENLABS_API_KEY")
    if not k:
        die("ELEVENLABS_API_KEY is not set in YT_VIDEOS/.env")
    return k


def el_synth(text: str, vc: dict) -> tuple[bytes, list[dict]]:
    body = json.dumps({"text": text, "model_id": vc.get("model_id", "eleven_multilingual_v2"),
                       "voice_settings": vc.get("settings", {"stability": 0.5, "similarity_boost": 0.8, "style": 0.15,
                                                              "use_speaker_boost": True})}).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{vc['voice_id']}/with-timestamps?output_format=mp3_44100_128",
        data=body, method="POST", headers={"xi-api-key": _el_key(), "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            res = json.loads(r.read())
    except urllib.error.HTTPError as e:
        die(f"ElevenLabs HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    al = res["alignment"]
    ch, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    heard, cur, cs = [], "", None
    for i, c in enumerate(ch + [" "]):
        if c.isspace():
            if cur:
                heard.append((cur, st[cs], en[i - 1]))
            cur, cs = "", None
            continue
        cs = i if cs is None else cs
        cur += c
    return base64.b64decode(res["audio_base64"]), align(text.split(), heard, 0.0, heard[-1][2] if heard else 0.0)


def el_voice_cfg(script: dict) -> dict:
    sib = json.loads((SIBLING / "config.json").read_text())["voice"]
    v = dict(sib["en"])
    v["model_id"] = sib.get("model_id", "eleven_multilingual_v2")
    v.update({k: val for k, val in (script.get("voice") or {}).items() if k in ("voice_id", "settings", "model_id")})
    return v


def pieces(text: str, limit: int) -> list[str]:
    sents = re.split(r"(?<=[.!?])\s+", text)
    out, cur = [], ""
    for s in sents:
        if cur and len(cur) + 1 + len(s) > limit:
            out.append(cur)
            cur = s
        else:
            cur = f"{cur} {s}".strip()
    return out + ([cur] if cur else [])


# ---------------------------------------------------------------- render
def to_wav(mp3: bytes, out: Path, sr: int):
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
        f.write(mp3)
        tmp = f.name
    run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-ac", "1", "-ar", str(sr), str(out)])
    os.unlink(tmp)


def edge_cfg(script: dict, st: dict, over: dict) -> dict:
    vc = dict(st["voice"]["edge"])
    vc.update({k: v for k, v in (script.get("voice") or {}).items() if k in ("voice", "rate", "pitch")})
    vc.update({k: v for k, v in over.items() if v})
    return vc


def sarvam_cfg(script: dict, st: dict, over: dict) -> dict:
    vc = dict(st["voice"]["sarvam"])
    vc.update({k: v for k, v in (script.get("voice") or {}).items() if k in ("speaker", "pace", "model")})
    if over.get("voice"):
        vc["speaker"] = over["voice"]
    if over.get("rate"):
        vc["pace"] = float(over["rate"])
    return vc


def sarvam_synth(text: str, vc: dict) -> tuple[bytes, list[dict]]:
    sys.path.insert(0, str(SIBLING / "scripts"))
    import tts_providers  # noqa: PLC0415  (shared with the Shorts skill)
    return tts_providers.sarvam_tts_words(text, "en", vc)


def cmd_render(a):
    cfg = load_cfg()
    pd = project_dir(a.slug)
    s = load_script(pd)
    st = style_cfg(cfg, s)
    out_wav, out_words = pd / "audio" / "narration.wav", pd / "audio" / "words.json"
    if out_words.exists() and not a.force:
        die(f"{out_words} exists - add --force to re-render (Sarvam and ElevenLabs spend credits)")
    text = narration(s)
    prov = a.provider or (s.get("voice") or {}).get("provider") or cfg["voice"]["provider"]
    sr = cfg["audio"]["sample_rate"]
    (pd / "audio").mkdir(exist_ok=True)
    if prov == "sarvam":
        vc = sarvam_cfg(s, st, {"voice": a.voice, "rate": a.rate})
        print(f"sarvam {vc['speaker']} pace {vc.get('pace')} · {len(text)} chars")
        mp3, words = sarvam_synth(text, vc)
        to_wav(mp3, out_wav, sr)
    elif prov == "edge":
        vc = edge_cfg(s, st, {"voice": a.voice, "rate": a.rate})
        print(f"edge voice {vc['voice']} rate {vc.get('rate')} · {len(text)} chars, one take")
        mp3, words = edge_synth(text, vc)
        to_wav(mp3, out_wav, sr)
    elif prov == "elevenlabs":
        vc = el_voice_cfg(s)
        parts = pieces(text, cfg["voice"]["elevenlabs_max_chars"])
        print(f"elevenlabs voice {vc['voice_id']} · {len(text)} chars in {len(parts)} request(s)")
        words, wavs, off = [], [], 0.0
        for k, p in enumerate(parts):
            mp3, w = el_synth(p, vc)
            wp = pd / "audio" / f"_part{k}.wav"
            to_wav(mp3, wp, sr)
            for x in w:
                words.append({"text": x["text"], "start": round(x["start"] + off, 3), "end": round(x["end"] + off, 3)})
            off += ffprobe_duration(wp)
            wavs.append(wp)
        lst = pd / "audio" / "_parts.txt"
        lst.write_text("".join(f"file '{w.name}'\n" for w in wavs))
        run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(out_wav)])
        for w in wavs:
            w.unlink()
        lst.unlink()
    else:
        die(f"unknown provider {prov}")
    if len(words) != len(text.split()):
        die("word count mismatch between narration and timings")
    write_json(out_words, words)
    dur = ffprobe_duration(out_wav)
    gaps = sorted(((words[i + 1]["start"] - words[i]["end"], words[i]["text"]) for i in range(len(words) - 1)), reverse=True)[:3]
    print(f"narration {dur/60:.2f} min · {len(words) / dur * 60:.0f} wpm (style target {st['wpm']}) · longest pauses "
          + ", ".join(f"{g:.2f}s after '{w}'" for g, w in gaps))
    tgt = float(s.get("minutes_target") or 0)
    if tgt and not 0.8 * tgt <= dur / 60 <= 1.2 * tgt:
        print(f"WARN: {dur/60:.1f} min vs target {tgt} min: adjust the pace (script.json voice.pace for sarvam, voice.rate for edge) or the script")


def cmd_sample(a):
    cfg = load_cfg()
    st = cfg["styles"][a.style]
    if (a.provider or cfg["voice"]["provider"]) == "sarvam":
        vc = sarvam_cfg({}, st, {"voice": a.voice, "rate": a.rate})
        mp3, words = sarvam_synth(a.line, vc)
        who = f"{vc['speaker']} pace {vc.get('pace')}"
    else:
        vc = edge_cfg({}, st, {"voice": a.voice, "rate": a.rate})
        mp3, words = edge_synth(a.line, vc)
        who = f"{vc['voice']} {vc.get('rate')}"
    Path(a.out).write_bytes(mp3)
    print(f"{a.out}: {who} · {len(words)} words")


def cmd_voices(_a):
    import edge_tts  # noqa: PLC0415
    for v in asyncio.run(edge_tts.list_voices()):
        if v["ShortName"].startswith(("en-US", "en-GB", "en-AU", "en-IN")) and "Multilingual" not in v["ShortName"]:
            print(v["ShortName"], v["Gender"], ", ".join(v.get("VoiceTag", {}).get("VoicePersonalities", [])), sep="\t")


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("render"); p.add_argument("slug"); p.add_argument("--provider")
    p.add_argument("--voice"); p.add_argument("--rate"); p.add_argument("--force", action="store_true")
    p.set_defaults(f=cmd_render)
    p = sp.add_parser("sample"); p.add_argument("line"); p.add_argument("--style", default="epic-myth")
    p.add_argument("--voice"); p.add_argument("--rate"); p.add_argument("--provider"); p.add_argument("--out", required=True)
    p.set_defaults(f=cmd_sample)
    p = sp.add_parser("voices"); p.set_defaults(f=cmd_voices)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
