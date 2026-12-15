"""Use the user's own edited narration (e.g. the Sarvam voice with some words re-recorded or spliced) instead of voice.py's.

  scripts/py scripts/use_voice.py <project> <audio file> [--outro 1.6]          the whole narration, edited
  scripts/py scripts/use_voice.py <project> <clip> --line 16                    ONE line replaced by the user's clip

--line N (0-based, as in script.json / capture.mjs check: "L16"): the clip's silence is trimmed and it replaces line N
in the CURRENT data/narration.wav (so earlier edits are kept); the spliced file is saved as data/user/narration-lineN.wav
and then aligned like a whole file. English: run words.py afterwards (exact word times from Whisper).

The project must already have been voiced once (data/narration.wav + lines.json + words.json from voice.py): the new
file is aligned to that narration with dynamic time warping on spectral features, so every line start / end, beat and
word time moves to where it now falls in the edited audio (a word made longer or shorter shifts everything after it).
Trailing silence is dropped. The old files are kept in data/user/. Then: capture.mjs check, cues, mix.py → video.
Re-running voice.py afterwards would overwrite the user's audio, so don't.
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('audio'); ap.add_argument('--outro', type=float, default=None); ap.add_argument('--line', type=int, default=None)
a = ap.parse_args(); P = Path(a.project); D = P / 'data'; U = D / 'user'; U.mkdir(parents=True, exist_ok=True)
SR, HOP = 24000, 480                                                     # 20 ms frames
for f in ('narration.wav', 'lines.json', 'words.json'):
    if not (D / f).exists(): raise SystemExit(f'data/{f} is missing: run voice.py once first (the alignment needs it)')
    if not (U / f).exists(): shutil.copy(D / f, U / f)                    # keep the generated originals once


def load(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).astype(np.float64)


def feat(x):
    f, _, Z = signal.stft(x, SR, nperseg=1024, noverlap=1024 - HOP); Pw = np.abs(Z) ** 2
    ed = np.geomspace(80, 8000, 25); idx = [np.searchsorted(f, e) for e in ed]
    B = np.log(np.array([Pw[idx[i]:max(idx[i] + 1, idx[i + 1])].sum(0) for i in range(24)]) + 1e-9); B -= B.mean(0)
    B = B.T; return B / (np.linalg.norm(B, axis=1, keepdims=True) + 1e-9)


if a.line is not None:                                                    # splice one line: current narration + the clip
    CL = json.loads((D / 'lines.json').read_text(encoding='utf-8'))['lines'][a.line]; sp = U / f'narration-line{a.line}.wav'
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    fm = 'aformat=sample_rates=48000:channel_layouts=mono'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(D / 'narration.wav'), '-i', str(a.audio), '-filter_complex',
                    f"[0]atrim=0:{CL['start']},{fm}[a];[0]atrim=start={CL['end']},asetpts=PTS-STARTPTS,{fm}[c];[1]{trim},{fm}[b];[a][b][c]concat=n=3:v=0:a=1",
                    str(sp)], check=True)
    print(f"line {a.line}: {CL['text']} | replaced by {Path(a.audio).name} -> {sp.name}"); a.audio = str(sp)
old, new = load(U / 'narration.wav'), load(a.audio)
e = np.abs(new) > 10 ** (-50 / 20); last = (np.nonzero(e)[0][-1] / SR) if e.any() else len(new) / SR
A, B = feat(old), feat(new[:int((last + 1.0) * SR)])
n, m = len(A), len(B); band = max(250, abs(n - m) + 150)
Dm = np.full((n + 1, m + 1), np.inf); Dm[0, 0] = 0
for i in range(1, n + 1):
    j0, j1 = max(1, i - band), min(m, i + band); c = 1 - B[j0 - 1:j1] @ A[i - 1]
    for j in range(j0, j1 + 1): Dm[i, j] = c[j - j0] + min(Dm[i - 1, j], Dm[i, j - 1], Dm[i - 1, j - 1])
i, j, mp = n, m, {}
while i > 0 and j > 0:
    mp.setdefault(i - 1, []).append(j - 1); k = int(np.argmin([Dm[i - 1, j - 1], Dm[i - 1, j], Dm[i, j - 1]]))
    i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
M = lambda t: round(float(np.median(mp[min(max(int(round(t / 0.02)), 0), n - 1)])) * 0.02, 3)

L = json.loads((U / 'lines.json').read_text(encoding='utf-8')); S = json.loads((P / 'script.json').read_text(encoding='utf-8'))
for l in L['lines']:
    d0 = l['end'] - l['start']; l['start'], l['end'] = M(l['start']), M(l['end'])
    if l.get('beat'): bl = l['beat'][1] - l['beat'][0]; l['beat'] = [l['end'], round(l['end'] + bl, 3)]
    if abs((l['end'] - l['start']) - d0) > 0.05: print(f"line {l.get('i', '?')}: {d0:.2f} s -> {l['end'] - l['start']:.2f} s")
W = json.loads((U / 'words.json').read_text(encoding='utf-8'))
for w in W: w['s'], w['e'] = M(w['s']), M(w['e'])
dur = round(L['lines'][-1]['end'] + (a.outro if a.outro is not None else float(S.get('outro', 1.2))), 3)
L['duration'], L['voice'] = dur, f'user audio: {Path(a.audio).name}'
(D / 'lines.json').write_text(json.dumps(L, indent=1, ensure_ascii=False), encoding='utf-8')
(D / 'words.json').write_text(json.dumps(W, indent=1, ensure_ascii=False), encoding='utf-8')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(a.audio), '-t', str(dur), '-ac', '1', '-ar', '48000', str(D / 'narration.wav')], check=True)
sys.path.insert(0, str(Path(__file__).resolve().parent)); import transcript; transcript.write(P)
print(f'data/narration.wav = {Path(a.audio).name} ({dur:.2f} s), lines + words + transcript.md re-timed. '
      'Next: before the build, show the user the audio and transcript for approval; after it, capture.mjs check, cues, mix.py')
