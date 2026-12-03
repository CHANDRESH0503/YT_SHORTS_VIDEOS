// Captions (same look as the faceless-shorts styles): 1-3 words, heavy white text with a thick ink outline,
// exactly ONE yellow word, centred in the lower third, popping in on its first word.
// Each script line has "caps": "WHY IS THE | SKY *BLUE?"  ("|" = next caption, "*" = the yellow word).
// Without "caps" the line is chunked automatically: 2-3 words, never across a , . ? ! (a lone "So," joins the next words),
// commas and full stops dropped from the text, the yellow word = the longest that is not a small word (the, to, is...).
// On the subscribe (cta) line the caption sits higher (CAP.yCta) so it never covers the subscribe button.
// A chunk appears 0.05 s before its first word and stays until the next chunk (or shortly after the line ends).
import { ctx, C, seg, lerp, eob, font, rr } from './lib.js';
import { T, lineWords, norm } from './timing.js';

export const CAP = { y: 1560, yCta: 1330, size: 104, sizeTa: 84, maxW: 960 };
let caps = [], lang = 'en', ctaLine = -1;

const STOP = new Set('the a an to of in on and but so is it its this that we you your our with for at by as be are was can has how do now when who just'.split(' '));
function autoChunks(text) {
  // chunks never cross a , . ? ! (a one-word phrase like "So," joins the next one)
  const per = lang === 'ta' ? 2 : 3, phrases = [[]];
  (lang === 'ta' ? text : text.toUpperCase()).split(/\s+/).filter(Boolean).forEach((w) => { phrases[phrases.length - 1].push(w); if (/[,.?!;:]$/.test(w)) phrases.push([]); });
  const ph = phrases.filter((p) => p.length);
  for (let i = 0; i < ph.length - 1; i++) if (ph[i].length === 1 && /,$/.test(ph[i][0])) { ph[i + 1] = ph[i].concat(ph[i + 1]); ph.splice(i, 1); i--; }
  const out = [];
  ph.forEach((ws) => { for (let i = 0; i < ws.length;) { const n = ws.length - i === per + 1 ? 2 : Math.min(per, ws.length - i); out.push(ws.slice(i, i + n)); i += n; } });
  const sc = (w) => (STOP.has(norm(w)) ? 0 : norm(w).length);                 // the yellow word: the longest that is not a small word
  return out.map((c) => { const k = c.reduce((b, w, j) => (sc(w) > sc(c[b]) ? j : b), 0); return c.map((w, j) => (j === k ? '*' + w : w)).join(' '); });
}

export function buildCaptions(script) {
  caps = []; lang = script.lang || 'en'; ctaLine = script.lines.findIndex((l) => l.cta);
  // subtitles are for ENGLISH videos only; Tamil shows the key terms only (pills + callouts). "captions": "off" turns them off in English too
  if (script.captions === 'off' || (lang !== 'en' && script.captions !== 'on')) return caps;
  script.lines.forEach((ln, i) => {
    const chunks = (ln.caps ? ln.caps.split('|') : autoChunks(ln.text)).map((s) => s.trim()).filter(Boolean);
    const ws = lineWords(i); if (!ws.length) return;
    const counts = chunks.map((c) => c.split(/\s+/).length), N = counts.reduce((a, b) => a + b, 0);
    let acc = 0, from = 0;
    chunks.forEach((c, j) => {
      const first = norm(c.split(/\s+/)[0].replace('*', ''));
      let idx = j === 0 ? 0 : ws.findIndex((w, k) => k > from && first && (norm(w.w) === first || (first.length > 2 && norm(w.w).startsWith(first))));
      if (idx < 0) idx = Math.max(from + (j ? 1 : 0), Math.min(ws.length - 1, Math.round(acc * ws.length / N)));
      acc += counts[j]; from = idx;
      caps.push({ line: i, s: ws[idx].s - 0.05, words: c.split(/\s+/).map((w) => ({ txt: w.replace('*', '').replace(/[,.;:]+$/, ''), hi: w.startsWith('*') })) });
    });
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.35 : next.s) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

/** draw one caption: words [{txt, hi}] centred at (x, y) */
export function captionText(words, x, y, sc = 1, size = lang === 'ta' ? CAP.sizeTa : CAP.size) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = font(size); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const sp = size * 0.28, ws = words.map((w) => ctx.measureText(w.txt).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const fit = Math.min(1, CAP.maxW / tw); ctx.scale(fit, fit);
  let cx = -tw / 2;
  words.forEach((w, i) => { ctx.lineWidth = size * 0.22; ctx.strokeStyle = C.ink; ctx.strokeText(w.txt, cx, 0); ctx.fillStyle = w.hi ? C.yellow : C.white; ctx.fillText(w.txt, cx, 0); cx += ws[i] + sp; });
  ctx.restore();
}
export function drawCaption(t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const lt = t - c.s, sc = lt < 0.16 ? lerp(0.72, 1, eob(seg(lt, 0, 0.16))) : 1;
  captionText(c.words, 540, c.line === ctaLine ? CAP.yCta : CAP.y, sc);           // the subscribe button sits at CAP.y on the cta line
}
