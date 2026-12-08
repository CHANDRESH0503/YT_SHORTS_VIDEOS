"""Narration. English: Kokoro-82M (Apache-2.0, fully local, $0). Tamil: Microsoft Edge neural voices via edge-tts
(free, needs internet, no account; ta-IN-ValluvarNeural male / ta-IN-PallaviNeural female), or Sarvam AI (paid,
the user's own API key). The channel's voice: Sarvam "aparna_en_edtech" (Aparna, educational) for Tamil AND English (the user set it;
the language code comes from "lang", so a persona reads either language). English with Sarvam: then run words.py (exact
word times from Whisper, which the subtitles need) and check_voice.py (what Whisper heard per line: a slurred word shows).

  scripts/py scripts/voice.py <project>        script.json -> data/narration.wav + data/lines.json (+ data/words.json for Tamil)
                                               + data/mouth.json (the host's lip-sync)
                                               + data/transcript.md (what the user approves, with the audio)
  scripts/py scripts/voice.py <project> --cost only print what Sarvam would charge for this script (no call, no credit)
  scripts/py scripts/voice.py --list           voices that narrate well (both languages)
  scripts/py scripts/voice.py --download       only fetch the Kokoro model (~340 MB, once)

script.json: { "lang": "en" | "ta", "voice": "am_puck" | "ta-IN-ValluvarNeural" | "aparna_en_edtech", "tts": "sarvam" (optional),
               "speed": 1.0, "lead": 0.35, "outro": 1.2, "gap": 0.28,
               "lines": [ { "text": "...", "caps": "...", "gap": 0.3, "beat": 1.2 }, ... ] }
One line = one CUT, not one sentence. Lines are grouped into whole sentences (a line ending in . ? ! or the Tamil full stop
closes one) and each sentence is spoken in ONE pass, so the intonation flows; then every cut inside it is located.
"beat": N on a line = the voice STOPS for N seconds after that line so a big moment (a blast, the engine starting) plays
on its own. It also ends the sentence group there. lines.json gets "beat": [start, end] for that line.
English: cuts are snapped to pauses in the audio, then run words.py for word timings (Whisper).
Tamil (Edge): Edge returns the exact time of every word, so the cuts and data/words.json are exact; words.py is NOT needed.
Sarvam: every line is its own request at 24 kHz (exact line times), cached in data/tts/ so a re-run never pays twice.
Sarvam gives no word times, so words inside a line are placed by their letters, snapped to the pauses at commas and
full stops (good to ~0.15 s; key big moments to line starts / ends and beats, not to a word in the middle of a line).
Sarvam key: SARVAM_API_KEY in the environment, or in a .env file in the project folder or any folder above it.
Model "sarvam_model" (default bulbul:v4-flash; personas like aparna_en_edtech) or "bulbul:v3" (names like vijay, kavitha).
Price (list, 2026): bulbul:v4-flash Rs 20 per 10,000 characters, bulbul:v3 Rs 30 per 10,000.
"""
import argparse, asyncio, base64, hashlib, io, json, os, re, subprocess, sys, tempfile, unicodedata, urllib.request, urllib.error
from difflib import SequenceMatcher
from pathlib import Path
import numpy as np
from scipy.io import wavfile

HOME = Path(os.environ.get('STICKMAN_HOME', Path.home() / '.stickman-explainer'))
KDIR = HOME / 'kokoro'
FILES = {
    'kokoro-v1.0.onnx': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx',
    'voices-v1.0.bin': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
}
GOOD = {
    'am_puck': 'EN · US male, lively, playful (default English)', 'am_michael': 'EN · US male, steady explainer', 'af_heart': 'EN · US female, warm',
    'af_bella': 'EN · US female, bright', 'bm_george': 'EN · UK male, documentary', 'bf_emma': 'EN · UK female, calm',
    'ta-IN-ValluvarNeural': 'TA · India male, clear (default Tamil)', 'ta-IN-PallaviNeural': 'TA · India female, warm',
    'ta-LK-KumarNeural': 'TA · Sri Lanka male', 'ta-LK-SaranyaNeural': 'TA · Sri Lanka female',
    'ta-MY-SuryaNeural': 'TA · Malaysia male', 'ta-SG-AnbuNeural': 'TA · Singapore male',
}
SR = 24000
SENT_END = r'[.?!।]["\')]*$'


def norm(w):
    w = unicodedata.normalize('NFC', w.lower())
    return ''.join(ch for ch in w if unicodedata.category(ch)[0] in 'LMN')


def ensure_models():
    KDIR.mkdir(parents=True, exist_ok=True)
    for name, url in FILES.items():
        p = KDIR / name
        if p.exists() and p.stat().st_size > 1_000_000: continue
        print(f'downloading {name} (once)...', flush=True)
        tmp = p.with_suffix('.part'); urllib.request.urlretrieve(url, tmp); tmp.rename(p)


def trim(x, thr=0.008):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x, 0.0
    a = max(0, idx[0] - int(0.01 * SR)); b = min(len(x), idx[-1] + int(0.03 * SR)); return x[a:b], a / SR


def silences(x, thr=0.012, min_len=0.06):
    hop = int(0.01 * SR); n = len(x) // hop
    rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1)); quiet = rms < thr * np.abs(x).max()
    out, st = [], None
    for f, q in enumerate(quiet):
        if q and st is None: st = f
        if (not q or f == n - 1) and st is not None:
            if (f - st) * 0.01 >= min_len: out.append((st * 0.01, f * 0.01))
            st = None
    return out


def write_mouth(P, y=None, sr=SR, fps=30):
    """data/mouth.json: how open the host's mouth is, per video frame, from the voice loudness (0..1)."""
    if y is None:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(P / 'data/narration.wav'), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        y = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    hop = sr // fps; n = len(y) // hop
    rms = np.sqrt(np.mean(y[:n * hop].reshape(n, hop) ** 2, axis=1))
    ref = np.percentile(rms[rms > 1e-4], 90) if np.any(rms > 1e-4) else 1.0
    v = np.clip(rms / (ref + 1e-9), 0, 1) ** 0.7; v[v < 0.12] = 0
    v = np.convolve(v, [0.25, 0.5, 0.25], mode='same')
    (P / 'data/mouth.json').write_text(json.dumps({'fps': fps, 'v': [round(float(a), 3) for a in v]}))


# ---------------- Tamil (and any Edge voice) ----------------
async def _edge(text, voice, rate):
    import edge_tts
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    kw = {'boundary': 'WordBoundary'}
    if proxy: kw['proxy'] = proxy
    c = edge_tts.Communicate(text, voice, rate=rate, **kw)
    audio, words = bytearray(), []
    async for ch in c.stream():
        if ch['type'] == 'audio': audio += ch['data']
        elif ch['type'] == 'WordBoundary': words.append((ch['text'], ch['offset'] / 1e7, (ch['offset'] + ch['duration']) / 1e7))
    return bytes(audio), words


def edge_say(text, voice, speed):
    rate = f'{round((speed - 1) * 100):+d}%'
    for attempt in range(3):
        try: mp3, words = asyncio.run(_edge(text, voice, rate)); break
        except Exception as e:
            if attempt == 2: raise SystemExit(f'Edge voice failed ({type(e).__name__}: {e}). It needs internet. Retry, or use estimate.py for a captions-only cut.')
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f: f.write(mp3); tmp = f.name
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', tmp, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    os.unlink(tmp)
    x, off = trim(np.frombuffer(raw, dtype=np.float32).astype(np.float64))
    return x, [(w, s - off, e - off) for w, s, e in words]


# ---------------- Sarvam AI (paid, the user's key) ----------------
SARVAM_PRICE = {'bulbul:v4-flash': 20, 'bulbul:v3': 30}            # rupees per 10,000 characters (list price)


def sarvam_key(P):
    k = os.environ.get('SARVAM_API_KEY')
    if k: return k.strip()
    for d in [P.resolve(), *P.resolve().parents, Path.cwd()]:
        f = d / '.env'
        if f.exists():
            for ln in f.read_text(encoding='utf-8', errors='ignore').splitlines():
                m = re.match(r'\s*SARVAM_API_KEY\s*=\s*["\']?([^"\'\s]+)', ln)
                if m: return m.group(1)
    raise SystemExit('No Sarvam key: put SARVAM_API_KEY=... in a .env file next to the project (or set the environment variable).')


def sarvam_say(text, P, voice, speed, lang, model):
    """one request per call; cached in data/tts/<hash>.wav so re-runs are free. Returns (audio float64 @ SR, None)."""
    body = {'text': text, 'language_code': {'ta': 'ta-IN', 'en': 'en-IN', 'hi': 'hi-IN'}.get(lang, lang), 'speaker': voice, 'model': model,
            'pace': round(float(speed), 2), 'speech_sample_rate': SR, 'enable_preprocessing': True}
    cache = P / 'data/tts'; cache.mkdir(parents=True, exist_ok=True)
    f = cache / (hashlib.sha1(json.dumps(body, sort_keys=True, ensure_ascii=False).encode('utf-8')).hexdigest()[:16] + '.wav')
    if not f.exists():
        req = urllib.request.Request('https://api.sarvam.ai/text-to-speech', data=json.dumps(body).encode('utf-8'), method='POST',
                                     headers={'api-subscription-key': sarvam_key(P), 'content-type': 'application/json'})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=90) as r: res = json.loads(r.read().decode('utf-8')); break
            except urllib.error.HTTPError as e:
                msg = e.read().decode('utf-8', 'ignore')[:400]
                if e.code in (429, 500, 502, 503) and attempt < 2: continue
                raise SystemExit(f'Sarvam refused ({e.code}): {msg}')
            except urllib.error.URLError as e:
                if attempt == 2: raise SystemExit(f'Sarvam unreachable: {e}')
        f.write_bytes(base64.b64decode(''.join(res['audios'])))
    sr, x = wavfile.read(f)
    x = x.astype(np.float64) / (32768.0 if x.dtype == np.int16 else 1.0)
    if x.ndim > 1: x = x.mean(axis=1)
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return trim(x, 0.01)[0], None


def place_words(toks, x):
    """word times inside one spoken clip from the letters, snapped to the audio's pauses at , . ? ! (Sarvam has no word times)."""
    n = len(x) / SR; wt = [max(1, len(norm(w))) + 2.5 for w in toks]; tot = sum(wt)
    pauses = [p for p in silences(x, thr=0.02, min_len=0.07) if 0.05 < p[0] and p[1] < n - 0.05]
    anchors = [(0, 0.0, 0.0)]                       # (token index that starts after the anchor, end of speech before, start after)
    acc = 0.0
    for k, w in enumerate(toks[:-1]):
        acc += wt[k]
        if re.search(r'[,.?!;:]$', w):
            guess = acc / tot * n; prev = anchors[-1][2]
            near = [p for p in pauses if p[0] > prev + 0.1 and abs((p[0] + p[1]) / 2 - guess) < 0.6]
            if near: p = min(near, key=lambda p: abs((p[0] + p[1]) / 2 - guess)); anchors.append((k + 1, p[0], p[1]))
    anchors.append((len(toks), n, n))
    times = []
    for (i0, _, s0), (i1, e1, _) in zip(anchors, anchors[1:]):
        span = max(0.05, e1 - s0); sw = sum(wt[i0:i1]); c = s0
        for k in range(i0, i1): d = span * wt[k] / sw; times.append((c, c + d * 0.92)); c += d
    return times


def align(script_words, heard, t1):
    a = [norm(w) for w in script_words]; b = [norm(h[0]) for h in heard]; times = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    i = 0
    while i < len(a):
        if times[i] is not None: i += 1; continue
        j = i
        while j < len(a) and times[j] is None: j += 1
        lo = times[i - 1][1] if i > 0 else 0.0; hi = times[j][0] if j < len(a) else t1
        if hi <= lo: hi = lo + 0.05 * (j - i)
        Ls = [max(1, len(a[k])) for k in range(i, j)]; tot = sum(Ls); c = lo
        for k, l in zip(range(i, j), Ls): d = (hi - lo) * l / tot; times[k] = (c, c + d * 0.9); c += d
        i = j
    return times


DASHES = re.compile(r'[\-‐-―−]')


def lint(S):
    """Stop before spending any voice time on a script the voice will read badly."""
    bad = []
    for i, ln in enumerate(S['lines']):
        tx = ln['text'].strip()
        if DASHES.search(tx): bad.append(f'line {i}: has a dash or hyphen (short or long). Rewrite it with a comma or a full stop, or as two words: {tx}')
        if '...' in tx or '…' in tx: bad.append(f'line {i}: has "..." (the voice stalls on it). Use a comma or a full stop: {tx}')
    if bad: raise SystemExit('script.json needs fixing before the voice:\n  ' + '\n  '.join(bad))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project', nargs='?'); ap.add_argument('--list', action='store_true'); ap.add_argument('--download', action='store_true')
    ap.add_argument('--voice'); ap.add_argument('--speed', type=float); ap.add_argument('--cost', action='store_true')
    a = ap.parse_args()
    if a.list:
        for k, v in GOOD.items(): print(f'{k:22s} {v}')
        print('Sarvam (paid, "tts": "sarvam", bulbul:v4-flash personas; the language comes from "lang"):\n'
              '  CHANNEL VOICE, Tamil and English: aparna_en_edtech (Aparna, educational, female, clear teacher)\n'
              '  only if the user asks: aparna_en_companion, ratan_hi_documentary, vijay_ta_narration, gokul_ta_narration\n'
              '  Full list: docs.sarvam.ai (Text to speech > Voices).')
        return
    if a.download: ensure_models(); return
    if not a.project: ap.error('project folder missing')
    P = Path(a.project); S = json.loads((P / 'script.json').read_text(encoding='utf-8'))
    lint(S)
    lang = S.get('lang', 'en'); voice = a.voice or S.get('voice') or ('ta-IN-ValluvarNeural' if lang == 'ta' else 'am_puck')
    sarvam = S.get('tts') == 'sarvam' or bool(re.fullmatch(r'[a-z]+_[a-z]+_[a-z]+', voice))
    edge = not sarvam and (lang != 'en' or '-' in voice)
    speed = a.speed or S.get('speed', 1.0); model = S.get('sarvam_model', 'bulbul:v4-flash')
    if sarvam:
        chars = sum(len(ln['text']) for ln in S['lines']); rs = chars / 10000 * SARVAM_PRICE.get(model, 30)
        print(f'Sarvam {model} {voice}: {chars} characters, about Rs {rs:.2f} (lines already in data/tts/ are free)', flush=True)
        if a.cost: return
        say = lambda text: sarvam_say(text, P, voice, speed, lang, model)
    elif edge:
        say = lambda text: edge_say(text, voice, speed)
    else:
        ensure_models()
        from kokoro_onnx import Kokoro
        k = Kokoro(str(KDIR / 'kokoro-v1.0.onnx'), str(KDIR / 'voices-v1.0.bin'))
        klang = 'en-gb' if voice.startswith('b') else 'en-us'
        say = lambda text: (trim(np.asarray(k.create(text, voice=voice, speed=speed, lang=klang)[0], dtype=np.float64))[0], None)
    groups, cur = [], []
    for i, ln in enumerate(S['lines']):
        cur.append(i)
        if sarvam or re.search(SENT_END, ln['text'].strip()) or ln.get('break') or ln.get('beat') or i == len(S['lines']) - 1: groups.append(cur); cur = []
    out = [np.zeros(int(S.get('lead', 0.35) * SR))]; t = len(out[0]) / SR; lines = [None] * len(S['lines']); words = []
    for g in groups:
        x, heard = say(' '.join(S['lines'][i]['text'] for i in g)); n = len(x) / SR
        if sarvam:                                 # one line per request: exact line times, word times from letters + pauses
            i = g[0]; toks = [w for w in S['lines'][i]['text'].split() if norm(w)]
            for w, (s, e) in zip(toks, place_words(toks, x)): words.append({'w': w, 'line': i, 's': round(t + s, 3), 'e': round(t + e, 3)})
            lines[i] = {'i': i, 'text': S['lines'][i]['text'], 'start': round(t, 3), 'end': round(t + n, 3)}
        elif heard is not None:                    # Edge: exact word times → exact cuts + words.json
            toks = [(w, i) for i in g for w in S['lines'][i]['text'].split() if norm(w)]
            tm = align([w for w, _ in toks], heard, n)
            for (w, i), (s, e) in zip(toks, tm): words.append({'w': w, 'line': i, 's': round(t + s, 3), 'e': round(t + e, 3)})
            for j, i in enumerate(g):
                ws = [w for w in words if w['line'] == i]
                a0 = 0.0 if j == 0 else ws[0]['s'] - t - 0.03; b0 = n if j == len(g) - 1 else ([w for w in words if w['line'] == g[j + 1]][0]['s'] - t - 0.03)
                lines[i] = {'i': i, 'text': S['lines'][i]['text'], 'start': round(t + max(0, a0), 3), 'end': round(t + b0, 3)}
        else:                                      # Kokoro: snap each cut to the nearest pause
            cuts = [0.0]
            if len(g) > 1:
                lens = np.array([len(say(S['lines'][i]['text'])[0]) for i in g], dtype=float); pauses = silences(x)
                for c in np.cumsum(lens)[:-1] / lens.sum() * n:
                    near = [p for p in pauses if abs((p[0] + p[1]) / 2 - c) < 0.4]
                    if near: p = min(near, key=lambda p: abs((p[0] + p[1]) / 2 - c)); cuts.append((p[0], p[1]))
                    else: cuts.append((c, c))
            for j, i in enumerate(g):
                a0 = 0.0 if j == 0 else cuts[j][1]; b0 = n if j == len(g) - 1 else cuts[j + 1][0]
                lines[i] = {'i': i, 'text': S['lines'][i]['text'], 'start': round(t + a0, 3), 'end': round(t + b0, 3)}
        for i in g: print(f'{i:2d} {lines[i]["start"]:6.2f}-{lines[i]["end"]:6.2f}  {S["lines"][i]["text"]}', flush=True)
        last = S['lines'][g[-1]]; bt = float(last.get('beat', 0) or 0)
        if bt > 0: lines[g[-1]]['beat'] = [round(t + n, 3), round(t + n + bt, 3)]
        gap = np.zeros(int((bt if bt > 0 else float(last.get('gap', S.get('gap', 0.28)))) * SR))
        out += [x, gap]; t += (len(x) + len(gap)) / SR
    out.append(np.zeros(int(float(S.get('outro', 1.2)) * SR)))
    y = np.concatenate(out); y = y / (np.abs(y).max() + 1e-9) * 0.9
    (P / 'data').mkdir(exist_ok=True)
    wavfile.write(P / 'data/narration.wav', SR, (y * 32767).astype(np.int16))
    dur = len(y) / SR
    meta = {'duration': round(dur, 3), 'voice': voice, 'speed': speed, 'lines': lines}
    if words:
        meta['words'] = 'letters' if sarvam else 'tts'
        (P / 'data/words.json').write_text(json.dumps(words, indent=1, ensure_ascii=False), encoding='utf-8')
        (P / 'data/words.txt').write_text('\n'.join(f"{w['s']:7.2f} {w['e']:7.2f}  L{w['line']:<2d} {w['w']}" for w in words), encoding='utf-8')
    (P / 'data/lines.json').write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding='utf-8')
    write_mouth(P, y)
    for n in ('narration.wav', 'lines.json', 'words.json'):     # use_voice.py's saved originals belong to the old take
        (P / 'data/user' / n).unlink(missing_ok=True)
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import transcript; transcript.write(P)
    if not 120 <= dur <= 180:
        print(f'LENGTH WARNING: the narration runs {dur:.1f} s; every video must be 120-180 s (2-3 minutes). Fix the script '
              '(add or merge a step; never pad with beats), re-run voice.py (only changed lines are paid again).', flush=True)
    got = '' if not words else ' + words.json (placed by letters and pauses, ~0.15 s)' if sarvam else ' + words.json (exact, from the voice)'
    todo = 'words.py, check_voice.py, then ' if lang == 'en' else ''
    print(f'data/narration.wav ({dur:.2f} s, {voice} x{speed}) + lines.json + mouth.json + transcript.md{got}. '
          f'Next: {todo}show the user the audio and data/transcript.md, and build nothing until they approve.')


if __name__ == '__main__':
    main()
