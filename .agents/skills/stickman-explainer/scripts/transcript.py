"""The review sheet the user approves: data/narration.wav's transcript, line by line.

  scripts/py scripts/transcript.py <project>      script.json + data/lines.json -> data/transcript.md

voice.py and use_voice.py run this themselves, so the times always match the current audio. Line numbers are 0-based,
the same as use_voice.py --line N and capture.mjs check. "pill" and "picture" come from each line of script.json.
The text is the script the voice was given, not a speech-to-text of the audio.
"""
import json, sys
from pathlib import Path


def write(P):
    P = Path(P)
    S = json.loads((P / 'script.json').read_text(encoding='utf-8'))
    L = json.loads((P / 'data/lines.json').read_text(encoding='utf-8'))
    clock = lambda t: f'{int(t // 60)}:{t % 60:04.1f}'
    cell = lambda s: str(s).replace('|', '/').replace('\n', ' ')
    mark = {'x': '✗', 'ok': '✓', 'dot': '●'}
    out = [f'# Transcript: {P.resolve().name}', '',
           f"Audio: `data/narration.wav` · {L['duration']:.1f} s · voice: {L.get('voice', '?')}", '',
           '| # | time | spoken line | silence after | pill | picture |', '|---|---|---|---|---|---|']
    for i, (s, l) in enumerate(zip(S['lines'], L['lines'])):
        pill = s.get('pill')
        beat = l.get('beat')
        out.append(f"| {i} | {clock(l['start'])} to {clock(l['end'])} | {cell(s['text'])} | "
                   f"{f'{beat[1] - beat[0]:.1f} s' if beat else ''} | "
                   f"{cell(mark.get(pill[0], '') + ' ' + pill[1]) if pill else ''} | {cell(s.get('picture', ''))} |")
    f = P / 'data/transcript.md'
    f.write_text('\n'.join(out) + '\n', encoding='utf-8')
    return f


if __name__ == '__main__':
    if len(sys.argv) != 2: raise SystemExit('usage: transcript.py <project>')
    print(write(sys.argv[1]))
