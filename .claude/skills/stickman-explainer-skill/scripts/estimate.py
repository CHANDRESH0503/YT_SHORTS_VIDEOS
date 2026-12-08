"""Estimated timing with NO voice: script.json -> data/lines.json + data/words.json.

  scripts/py scripts/estimate.py <project> [--wps 2.8] [--dry]

--dry: only print the estimated length (and whether it is inside the 120-180 s rule); writes nothing. Use it on the
draft script before showing it for approval, and on a project whose real voice already exists.
Both modes also print a RETENTION MAP: swipe risks (hook over 3 s, line 0 not the title's question, first fix after
0:30, lines over 8.5 s of talk, dead air, 22+ s without a new problem / question / beat, no beat in the middle 35-65 %,
run-through outside the final 15-25 s, ending over 8 s, a subscribe line, length outside the 2:00-2:15 aim). It uses the real
voice timing (data/lines.json) when it exists. Warnings only; see references/retention.md.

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
msg = f'estimated length {dur:.1f} s ({dur / 60:.2f} min): ' + ('inside the 120-180 s rule' + (' (aim for 2:00-2:15, ~125-132 s on this estimate: the real voice can drift ~10 %)' if not 125 <= dur <= 132 else '') if ok else 'OUTSIDE the 120-180 s rule: ' + ('add a real missing step or a clearer comparison' if dur < 120 else 'merge or drop the most technical step'))


def retention_map(L, D, src):
    """Swipe-risk warnings from line timing (references/retention.md). Warns only; never fails."""
    W = []
    sl = S['lines']
    if L[0]['end'] > 3.0: W.append(f'hook line ends at {L[0]["end"]:.1f} s: the hook must be said (and its bang land) inside 3 s')
    if '?' not in sl[0]['text']: W.append('line 0 is not a question: it should ask the title\'s exact question about the object on screen')
    fix = next((x for x, ln in zip(L, sl) if (ln.get('pill') or [''])[0] == 'ok'), None)
    if fix is None or fix['end'] > 30: W.append('the first fix (✓ pill) ' + (f'ends at {fix["end"]:.0f} s' if fix else 'is missing') + ': the first problem, its fix and the visible change must land by 0:30')
    if any(ln.get('cta') or re.search(r'subscri|சப்ஸ்கிரைப்', ln['text'], re.I) for ln in sl):
        W.append('a subscribe line / cta: end on the working result instead, no subscribe end card')
    if not 120 <= D <= 135: W.append(f'length {D:.0f} s: aim for 2:00-2:15 (the channel\'s best-viewed Shorts were the short ones)')
    for x in L:
        if x['end'] - x['start'] > 8.5:
            W.append(f'line {x["i"]} is {x["end"] - x["start"]:.1f} s of talk: split it so the picture changes with each half')
    for p, q in zip(L, L[1:]):
        if 'beat' not in p and q['start'] - p['end'] > 0.7:
            W.append(f'{q["start"] - p["end"]:.1f} s of dead air after line {p["i"]} with no beat: close it or make it a beat')
    # a re-hook = a new visible problem (✗ pill), a question, or a big moment (beat)
    hooks = [x['start'] for x, ln in zip(L, sl) if (ln.get('pill') or [''])[0] == 'x' or '?' in ln['text'] or ln.get('beat')]
    last_x = max((i for i, ln in enumerate(sl) if (ln.get('pill') or [''])[0] == 'x'), default=0)
    stop = L[last_x]['end']
    prev = L[0]['end']
    for h in [h for h in hooks if h > prev] + [stop]:
        if h - prev > 22: W.append(f'{prev:.0f}-{h:.0f} s: {h - prev:.0f} s with no new problem, question or big moment (the mid-video swipe zone): bring the next ✗ forward or split the step')
        prev = max(prev, h)
    beats = [x['beat'][0] for x in L if 'beat' in x]
    if not any(0.35 * D <= b <= 0.65 * D for b in beats):
        W.append(f'no big moment (beat) between {0.35 * D:.0f} and {0.65 * D:.0f} s: the middle needs a payoff (first time it really works)')
    run = next((i for i in range(last_x + 1, len(sl)) if (sl[i].get('pill') or [''])[0] == 'dot'), None)
    end = next((i for i, ln in enumerate(sl) if ln.get('part') == 'end'), len(sl) - 1)
    if run is not None and not 15 <= D - L[run]['start'] <= 25:
        W.append(f'the run-through + ending take the last {D - L[run]["start"]:.0f} s: make them the final 15-25 s (one complete cycle, then the working result)')
    if D - L[end]['start'] > 8: W.append(f'the ending takes {D - L[end]["start"]:.0f} s: one short line on the working result, under 8 s')
    print(f'retention map ({src}): ' + ('no swipe risks found' if not W else f'{len(W)} swipe risk(s)'))
    for w in W: print('  ! ' + w)


real = P / 'data/lines.json'
R = json.loads(real.read_text(encoding='utf-8')) if real.exists() else None
if R and not R.get('estimated') and len(R['lines']) == len(lines):
    retention_map(R['lines'], R['duration'], 'real voice timing')
else:
    retention_map(lines, dur, 'estimated timing')
if a.dry: print(msg); raise SystemExit(0)
(P / 'data').mkdir(exist_ok=True)
(P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'estimated': True, 'lines': lines}, indent=1, ensure_ascii=False), encoding='utf-8')
(P / 'data/words.json').write_text(json.dumps(words, indent=1, ensure_ascii=False), encoding='utf-8')
(P / 'data/mouth.json').unlink(missing_ok=True)
print(f'estimated timing: {len(lines)} lines, {len(words)} words, {dur:.2f} s -> data/lines.json, data/words.json')
print(msg)
