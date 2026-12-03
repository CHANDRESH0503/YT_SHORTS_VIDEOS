"""Listen-check an ENGLISH narration with Whisper: what was actually said, line by line, against the script.

  scripts/py scripts/check_voice.py <project> [--min 0.8]

Each line of data/lines.json is cut from data/narration.wav and transcribed on its own (faster-whisper small.en, CPU).
A line whose heard words match the script less than --min (0..1) is flagged: a slurred or skipped word, wrong stress,
a swallowed list ("suck in, squeeze, bang" said too fast). Fix: rewrite that line's punctuation (full stops between list
items slow the voice down) and re-voice only that line (voice.py caches the rest), or let the user replace it with
use_voice.py --line N. Whisper mishears some names; read the flagged lines, don't trust the number alone.
"""
import argparse, json, re, subprocess, sys
from difflib import SequenceMatcher
from pathlib import Path
import numpy as np
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--min', type=float, default=0.8)
a = ap.parse_args(); P = Path(a.project)
S = json.loads((P / 'script.json').read_text(encoding='utf-8'))
if S.get('lang', 'en') != 'en': raise SystemExit('check_voice.py is for English narration (Whisper small.en)')
L = json.loads((P / 'data/lines.json').read_text(encoding='utf-8'))['lines']
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(P / 'data/narration.wav'), '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                                 capture_output=True, check=True).stdout, dtype=np.float32)
from faster_whisper import WhisperModel
model = WhisperModel('small.en', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r"[^a-z0-9' ]", ' ', s.lower().replace('-', ' ')).split()
NUM = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten'}
bad = 0
for i, l in enumerate(L):
    seg = x[int(max(0, l['start'] - 0.15) * 16000):int((l['end'] + 0.25) * 16000)]
    heard = ' '.join(s.text for s in model.transcribe(seg, language='en', beam_size=5)[0]).strip()
    want = S['lines'][i]['text']; hw = [NUM.get(w, w) for w in norm(heard)]
    r = SequenceMatcher(None, norm(want), hw).ratio()
    flag = r < a.min; bad += flag
    print(f"{'CHECK' if flag else 'ok   '} L{i:<2d} {r:4.2f}  {want}" + (f"\n             heard: {heard}" if flag else ''))
print(f'{bad} line(s) to listen to' if bad else 'VOICE OK: every line says what the script says')
