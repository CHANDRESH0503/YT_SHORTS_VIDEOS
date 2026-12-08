"""Estimated timing with NO voice: script.json -> data/lines.json + data/words.json.

  scripts/py scripts/estimate.py <project> [--wps 2.8] [--dry]

--dry: only print the estimated length (and whether it is inside the 120-180 s rule); writes nothing. Use it on the
draft script before showing it for approval, and on a project whose real voice already exists.

Use it for a captions-only video (the user records the voiceover later, to the captions), or to preview a cut
before the real voice exists. Each word gets a length from its letters; commas and mid-line full stops add pauses.
When the real narration is ready, voice.py + words.py overwrite both files and everything re-times itself.
Only the Python standard library is needed.
"""
import argparse, json, re, unicodedata
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument('project')
ap.add_argument('--dry', action='store_true', help='print the estimated length only; write nothing')
ap.add_argument('--wps', type=float, default=None, help='speaking rate in words per second (default: English 2.8, Tamil 1.9)')
a = ap.parse_args()
P = Path(a.project)
S = json.loads((P / 'script.json').read_text(encoding='utf-8'))
bad = [f'line {i}: {ln["text"]}' for i, ln in enumerate(S['lines']) if re.search(r'[\-‐-―−]', ln['text'])]
if bad: raise SystemExit('No dashes or hyphens in the narration (the voice reads them badly). Use a comma or a full stop:\n  ' + '\n  '.join(bad))
wps = a.wps or (2.8 if S.get('lang', 'en') == 'en' else 1.9)
speed = S.get('speed', 1.0)
t = float(S.get('lead', 0.4))
lines, words = [], []
for i, ln in enumerate(S['lines']):
    toks = ln['text'].split()
    letters = [sum(1 for ch in w if unicodedata.category(ch)[0] in 'LN') or 1 for w in toks]
    base = len(toks) / (wps * speed)                                   # seconds of pure speech for this line
    unit = base / sum(l + 2.5 for l in letters)
    start = t
    for w, l in zip(toks, letters):
        d = (l + 2.5) * unit
        words.append({'w': w, 'line': i, 's': round(t, 3), 'e': round(t + d * 0.92, 3)})
        t += d
        if w.endswith(','): t += 0.16
        elif re.search(r'[.?!]$', w) and w is not toks[-1]: t += 0.32
    lines.append({'i': i, 'text': ln['text'], 'start': round(start, 3), 'end': round(t, 3)})
    bt = float(ln.get('beat', 0) or 0)                                 # a silent beat after the line (a big moment plays alone)
    if bt > 0: lines[-1]['beat'] = [round(t, 3), round(t + bt, 3)]; t += bt
    t += float(ln.get('gap', S.get('gap', 0.32)))
dur = lines[-1]['end'] + float(S.get('outro', 0.9))
ok = 120 <= dur <= 180
msg = f'estimated length {dur:.1f} s ({dur / 60:.2f} min): ' + ('inside the 120-180 s rule' + (' (near an edge: the real voice can drift ~10 %, aim for 135-165 s)' if not 132 <= dur <= 168 else '') if ok else 'OUTSIDE the 120-180 s rule: ' + ('add a real missing step or a clearer comparison' if dur < 120 else 'merge or drop the most technical step'))
if a.dry: print(msg); raise SystemExit(0)
(P / 'data').mkdir(exist_ok=True)
(P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'estimated': True, 'lines': lines}, indent=1, ensure_ascii=False), encoding='utf-8')
(P / 'data/words.json').write_text(json.dumps(words, indent=1, ensure_ascii=False), encoding='utf-8')
(P / 'data/mouth.json').unlink(missing_ok=True)
print(f'estimated timing: {len(lines)} lines, {len(words)} words, {dur:.2f} s -> data/lines.json, data/words.json')
print(msg)
