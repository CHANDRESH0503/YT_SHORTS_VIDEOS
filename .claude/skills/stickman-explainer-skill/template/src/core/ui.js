// On-screen text for the "build it one problem at a time" style (no running subtitles):
//   pills    a status pill at the top centre for the step: ✗ problem (red), ✓ fix (green), ● idea (orange).
//            From script.json: a line's "pill": ["x" | "ok" | "dot", "text"], optional "pillAt": word index (default: line start).
//            A pill stays until the next pill replaces it (or 4 s after its line ends).
//   callout  a part's name on a leader line, in WORLD space but always the same size on screen (CAM.z compensated).
//   chip     a small tag (numbers, steps) in world space, same size on screen.
import { ctx, C, W, H, CAM, clamp, lerp, seg, eo, eob, font, rr, TAU } from './lib.js';
import { L, Le, Wn, T } from './timing.js';

export const PILL = { y: 210, size: 52, sizeTa: 48 };
const KIND = { x: { c: '#E5484D', g: 'x' }, ok: { c: '#3DBE6A', g: 'ok' }, dot: { c: '#F5A524', g: 'dot' } };
let pills = [], lang = 'en';

export function buildPills(script) {
  lang = script.lang || 'en'; pills = [];
  script.lines.forEach((ln, i) => {
    if (!ln.pill) return; const [k, txt] = ln.pill;
    pills.push({ kind: KIND[k] ? k : 'dot', txt, s: ln.pillAt != null ? Wn(ln.pillAt, i) : L(i) + 0.1, line: i });
  });
  pills.forEach((p, k) => { const nx = pills[k + 1]; p.e = Math.min(nx ? nx.s : T.dur, Le(p.line) + 4); });
  return pills;
}
export const pillList = () => pills;

function glyph(kind, x, y, r) {
  const K = KIND[kind]; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = K.c; ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.26; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (kind === 'x') { const d = r * 0.38; ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d); ctx.stroke(); }
  else if (kind === 'ok') { ctx.moveTo(x - r * 0.42, y + r * 0.02); ctx.lineTo(x - r * 0.1, y + r * 0.34); ctx.lineTo(x + r * 0.45, y - r * 0.3); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
}
/** one pill centred at (x, y); a 0..1 visibility, sc scale */
export function pill(kind, txt, x, y, a = 1, sc = 1) {
  if (a <= 0.001 || sc <= 0.001) return;
  const size = lang === 'ta' ? PILL.sizeTa : PILL.size;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = a; ctx.font = font(size, 800);
  const tw = ctx.measureText(txt).width, r = size * 0.62, h = size * 1.75, w = tw + r * 2 + size * 1.3, x0 = -w / 2;
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  rr(x0, -h / 2, w, h, h / 2); ctx.fillStyle = 'rgba(22,24,32,0.92)'; ctx.fill(); ctx.shadowColor = 'transparent';
  rr(x0, -h / 2, w, h, h / 2); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 3; ctx.stroke();
  glyph(kind, x0 + h / 2, 0, r); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x0 + h / 2 + r + size * 0.42, size * 0.04);
  ctx.restore();
}
export function drawPills(t) {
  for (const p of pills) {
    if (t < p.s - 0.01 || t > p.e + 0.3) continue;
    const lt = t - p.s, out = seg(t, p.e, p.e + 0.25);
    pill(p.kind, p.txt, 540, PILL.y - 30 * out, (1 - out) * clamp(lt / 0.12), lerp(0.6, 1, eob(clamp(lt / 0.28))));
  }
}

/** callout: dot on the part at world (x, y), leader line to a label (dx, dy) SCREEN px away. p 0..1 appear, a fade. */
export function callout(txt, x, y, p, o = {}) {
  if (p <= 0.001) return; const a = o.a ?? 1; if (a <= 0.001) return;
  let dx = o.dx ?? 170, dy = o.dy ?? -120; const col = o.color || '#3DBE6A', size = o.size || 40;
  ctx.save(); ctx.translate(x, y); ctx.scale(1 / CAM.z, 1 / CAM.z); ctx.globalAlpha = a;
  // keep the label on screen: if it would run off one side, flip the leader to the other side (and nudge it vertically)
  { const m = ctx.getTransform(), sx = m.e, sy = m.f, k = Math.hypot(m.a, m.b) || 1; ctx.font = font(size, 800);
    const lw = (ctx.measureText(txt).width + size * 1.4) * k, M = 28;
    if (dx >= 0 && sx + dx * k + lw > W - M) dx = sx - dx * k - lw >= M ? -dx : dx - (sx + dx * k + lw - (W - M)) / k;
    else if (dx < 0 && sx + dx * k - lw < M) dx = sx - dx * k + lw <= W - M ? -dx : dx + (M - (sx + dx * k - lw)) / k;
    const hh = size * 0.8 * k; if (sy + dy * k - hh < 300) dy = (300 + hh - sy) / k; if (sy + dy * k + hh > H - 330) dy = (H - 330 - hh - sy) / k; }
  const lp = eo(seg(p, 0.15, 0.6)), ex = dx * lp, ey = dy * lp;
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(10,12,20,0.55)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.stroke();
  const dp = eob(clamp(p / 0.25)); ctx.beginPath(); ctx.arc(0, 0, 13 * dp, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 7 * dp, 0, TAU); ctx.fillStyle = col; ctx.fill();
  const cp = eob(seg(p, 0.45, 0.85));
  if (cp > 0.001) {
    ctx.translate(dx, dy); ctx.scale(cp, cp); ctx.font = font(size, 800); const tw = ctx.measureText(txt).width, h = size * 1.6, w = tw + size * 1.4, side = dx >= 0 ? 0 : -w;
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    rr(side, -h / 2, w, h, 12); ctx.fillStyle = 'rgba(22,24,32,0.92)'; ctx.fill(); ctx.shadowColor = 'transparent';
    rr(side + 10, -h / 2 + 12, 8, h - 24, 4); ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, side + size * 0.9, size * 0.04);
  }
  ctx.restore();
}
/** a small chip at world (x, y), constant screen size. on: highlighted (coloured) */
export function chip(txt, x, y, sc = 1, o = {}) {
  if (sc <= 0.001) return; const size = o.size || 40, on = o.on ?? true;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc / CAM.z, sc / CAM.z); ctx.globalAlpha = o.a ?? 1; ctx.font = font(size, 800);
  const tw = ctx.measureText(txt).width, h = size * 1.6, w = tw + size * 1.2;
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  rr(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = on ? (o.color || '#F5A524') : 'rgba(22,24,32,0.85)'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = on ? (o.fg || '#1D1E24') : 'rgba(255,255,255,0.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, size * 0.04);
  ctx.restore();
}
