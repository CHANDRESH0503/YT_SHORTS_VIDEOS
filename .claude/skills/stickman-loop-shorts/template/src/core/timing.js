// Timing: everything on screen is placed on the narration's clock.
//   data/lines.json  { duration, lines: [{ i, text, start, end }] }   (voice.py, or estimate.py)
//   data/words.json  [{ w, line, s, e }]                                (voice.py for Tamil, words.py for English, or estimate.py)
//   data/mouth.json  { fps, v: [0..1] }  optional: how open the host's mouth is (voice loudness), for lip-sync
// L(i) = line i start · Le(i) = line i end
// Wd(word, line) = start of the first word in that line matching the prefix (works for Tamil too; throws if missing)
// Wn(n, line) = start of the n-th word (0-based) of that line: the safe way to key a Tamil word
export const T = { dur: 0, lines: [], words: [], mouth: null };
export const norm = (w) => String(w).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}']+/gu, '');

export async function loadTiming() {
  const get = async (f, opt) => { const r = await fetch(f, { cache: 'no-store' }); if (!r.ok) { if (opt) return null; throw new Error(`missing ${f}: run voice.py (+ words.py for English) or estimate.py`); } return r.json(); };
  const lines = await get('data/lines.json'), words = await get('data/words.json');
  T.lines = lines.lines; T.words = words; T.dur = lines.duration; T.mouth = await get('data/mouth.json', true);
  return T;
}
export const L = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); return l.start; };
export const Le = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); return l.end; };
export function Wd(word, line, which = 's') {
  const n = norm(word);
  const hit = T.words.find((w) => (line == null || w.line === line) && norm(w.w).startsWith(n));
  if (!hit) throw new Error(`word "${word}" not found${line != null ? ` in line ${line}` : ''}`);
  return hit[which];
}
export function Wn(n, line, which = 's') {
  const ws = lineWords(line); const w = ws[n < 0 ? ws.length + n : n];
  if (!w) throw new Error(`line ${line} has no word #${n} (it has ${ws.length})`); return w[which];
}
export const lineWords = (i) => T.words.filter((w) => w.line === i);
/** 0..1 how open the mouth is at time t: from the voice loudness, else from the word timings */
export function talk(t) {
  if (T.mouth) { const v = T.mouth.v, f = t * T.mouth.fps, i = Math.floor(f); if (i < 0 || i >= v.length - 1) return 0; return v[i] + (v[i + 1] - v[i]) * (f - i); }
  const w = T.words.find((w) => t >= w.s && t <= w.e); if (!w) return 0;
  const p = (t - w.s) / Math.max(0.05, w.e - w.s); return 0.35 + 0.45 * Math.abs(Math.sin(p * Math.PI * Math.max(1, Math.round((w.e - w.s) / 0.12))));
}
/** the silent beat after line i ("beat" in script.json): { s, e } (s = e = line end if the line has none) */
export const Bt = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i}`); const b = l.beat || [l.end, l.end]; return { s: b[0], e: b[1] }; };
