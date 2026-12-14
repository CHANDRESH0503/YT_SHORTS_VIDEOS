// The COMPONENT KIT: everything a shot draws. Flat colours, ink outlines, soft gloss: the same look as the host.
// import * as K from './core/kit.js'  →  K.host, K.cameo, K.bgPaper, K.icon('earth', ...), K.arrow(...), K.introScene(...)
import { ctx, W, H, C, OUT, TAU, lerp, clamp, seg, eo, eio, eob, rnd, rr, circle, ell, line, fo, fillAll, font, bigText, text, BRAND } from './lib.js';
import { host, cameo, bulbIcon, HOST, POSES, ik2 } from './host.js';
export { host, cameo, HOST, POSES, bulbIcon, ik2 };
export { C };

export const GROUND = 1440;          // where people stand in stage / room shots
export const SAFE = { top: 140, capTop: 1460, capBottom: 1660 };   // keep art out of the caption band (y 1460-1660)

// ═════════════════════════ BACKGROUNDS (full frame) ═════════════════════════
/** the channel's home stage: soft sky, drifting clouds, sand floor (intro + outro, and any "people" shot) */
export function bgStage(t = 0, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND); g.addColorStop(0, o.sunset ? '#F6A96B' : C.sky); g.addColorStop(1, o.sunset ? '#FCE3B0' : C.skyLight);
  ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, GROUND + 400);
  for (let i = 0; i < 4; i++) cloud(((i * 330 + t * 18 + 100) % 1500) - 200, 260 + rnd(i) * 420, 0.7 + rnd(i + 9) * 0.5);
  ctx.fillStyle = C.sand; ctx.fillRect(-400, GROUND, W + 800, H - GROUND + 400);
  ctx.fillStyle = C.sandDark; ctx.fillRect(-400, GROUND, W + 800, 14);
}
/** cream paper with a dot grid: the default explainer background */
export function bgPaper(o = {}) {
  fillAll(o.color || C.paper); ctx.fillStyle = C.paperLine;
  for (let y = 60; y < H; y += 80) for (let x = 40; x < W; x += 80) { ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); }
}
/** dark green board (chalk-talk feel: use white/yellow outlines on it) */
export function bgBoard() { fillAll(C.board); ctx.strokeStyle = C.boardLine; ctx.lineWidth = 3; for (let y = 120; y < H; y += 120) { ctx.beginPath(); ctx.moveTo(-100, y); ctx.lineTo(W + 100, y); ctx.stroke(); } }
/** night sky / outer space with twinkling stars */
export function bgSpace(t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0E1430'); g.addColorStop(1, C.nightLight); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
  for (let i = 0; i < 90; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); ctx.globalAlpha = a; circle(rnd(i) * W, rnd(i + 50) * H, 2 + rnd(i + 99) * 3, C.white); } ctx.globalAlpha = 1;
}
/** just sky (o.sunset for orange), no ground */
export function bgSky(t = 0, o = {}) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, o.sunset ? '#E8704A' : '#5BB8EC'); g.addColorStop(1, o.sunset ? '#FCD9A0' : C.skyLight); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800); }
/** plain room: wall + floor (o.wall colour) */
export function bgRoom(o = {}) { fillAll(o.wall || '#F1E7D6'); ctx.fillStyle = '#E3D5BD'; ctx.fillRect(-400, GROUND - 60, W + 800, 60); ctx.fillStyle = '#C99F7A'; ctx.fillRect(-400, GROUND, W + 800, H); }
/** two halves (comparisons): left colour / right colour, ink divider */
export function bgSplit(a = '#DDEFFF', b = '#FFE6D5') { ctx.fillStyle = a; ctx.fillRect(-400, -400, 540 + 400, H + 800); ctx.fillStyle = b; ctx.fillRect(540, -400, 940, H + 800); line([[540, -50], [540, H + 50]], C.ink, OUT); }

// ═════════════════════════ PEOPLE ═════════════════════════
// Side characters in the host's style, different outfits. NEVER dress an extra like the host (teal cap + orange tunic).
export const EXTRAS = {
  friend: { body: C.blue, bodyDark: C.blueDark, hat: 'hair', badgeOn: false },
  kid: { body: C.green, bodyDark: C.greenDark, hat: 'beanie', cap: C.red, capDark: C.redDark, badgeOn: false },
  gran: { body: C.purple, bodyDark: C.purpleDark, hat: 'bow', cap: C.pink, capDark: '#D45C8B', badgeOn: false },
  boss: { body: '#5A6274', bodyDark: '#454C5C', hat: 'tophat', cap: C.ink, capDark: C.red, badgeOn: false },
  scientist: { body: C.white, bodyDark: C.greyLight, hat: 'none', badgeOn: false },
  pal: { body: C.yellow, bodyDark: C.yellowDark, hat: 'beanie', cap: C.blue, capDark: C.blueDark, badgeOn: false },
};
/** a side character: same options as host(), plus who: a key of EXTRAS (or style: {...} for a custom outfit) */
export function person(o = {}) { host({ ...o, style: o.style || EXTRAS[o.who || 'friend'] }); }

// ═════════════════════════ ICONS ═════════════════════════
// icon(name, x, y, s, o): centred at (x, y), ~200 px wide at s = 1. o.t animates (spin, flicker), o.p / o.level fills.
export const ICONS = ['sun', 'moon', 'earth', 'cloud', 'rain', 'drop', 'fire', 'bulb', 'heart', 'brain', 'clock', 'coin', 'money', 'phone', 'book', 'rocket',
  'tree', 'atom', 'magnifier', 'gear', 'star', 'house', 'car', 'battery', 'bolt', 'apple', 'eye', 'thermometer', 'virus', 'molecule', 'question', 'exclaim', 'check', 'cross', 'globe', 'plane', 'food', 'water', 'wifi', 'lock'];
export function icon(name, x, y, s = 1, o = {}) {
  if (s <= 0.001) return;
  const t = o.t || 0; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0); const lw = OUT / Math.max(0.6, Math.min(1.4, s)) * 1.0;
  switch (name) {
    case 'sun': { ctx.save(); ctx.rotate(t * 0.4); for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); rr(-12, -130, 24, 40, 12); fo(C.yellowDark, 0); } ctx.restore(); circle(0, 0, 82, C.yellow, C.ink, lw); ell(-28, -30, 18, 26, 'rgba(255,255,255,0.6)', 0.5); break; }
    case 'moon': { ctx.beginPath(); ctx.arc(0, 0, 90, 0.6, TAU - 0.6 + 0.0001, false); ctx.arc(45, -20, 70, TAU - 0.9, 0.9 + 0.3, true); ctx.closePath(); fo('#F4EBC8', lw); circle(-30, 20, 12, '#E2D6A6'); circle(-10, -40, 8, '#E2D6A6'); break; }
    case 'earth': case 'globe': { circle(0, 0, 95, C.blue); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 95, 0, TAU); ctx.clip(); const sh = (t * 30) % 380;
      for (const dx of [-sh, 380 - sh]) { ell(dx - 30, -30, 45, 32, C.green, 0.4); ell(dx + 40, 30, 38, 46, C.green, -0.3); ell(dx - 60, 55, 24, 16, C.green); ell(dx + 120, -50, 40, 28, C.green); }
      ell(40, 40, 110, 80, 'rgba(0,0,0,0.12)'); ctx.restore(); circle(0, 0, 95, null, C.ink, lw); ell(-40, -45, 16, 26, 'rgba(255,255,255,0.5)', 0.6); break; }
    case 'cloud': cloud(0, 0, 1, lw); break;
    case 'rain': { cloud(0, -40, 0.9, lw); for (let i = 0; i < 5; i++) { const yy = ((t * 260 + i * 37) % 120); drop(-70 + i * 35, 40 + yy, 0.18, lw); } break; }
    case 'drop': case 'water': drop(0, 0, 1, lw); break;
    case 'fire': { const f = 1 + Math.sin(t * 14) * 0.05; ctx.scale(1, f); flame(0, 0, 1, C.orange, lw); flame(0, 25, 0.55, C.yellow, 0); break; }
    case 'bulb': { if (o.on !== false) { ctx.globalAlpha = 0.35; circle(0, -25, 120, C.yellow); ctx.globalAlpha = 1; } circle(0, -25, 75, o.on === false ? C.greyLight : C.yellow, C.ink, lw); rr(-38, 45, 76, 50, 10); fo(C.grey, lw); line([[-30, 62], [30, 62]], C.ink, 5); line([[-20, -40], [0, -10], [20, -40]], C.orangeDark, 6); break; }
    case 'heart': { const b = 1 + 0.08 * Math.max(0, Math.sin(t * 8)); ctx.scale(b, b); ctx.beginPath(); ctx.moveTo(0, 80); ctx.bezierCurveTo(-140, -10, -70, -110, 0, -45); ctx.bezierCurveTo(70, -110, 140, -10, 0, 80); fo(C.red, lw); ell(-45, -40, 14, 22, 'rgba(255,255,255,0.55)', 0.6); break; }
    case 'brain': { ctx.beginPath(); for (const [dx, dy, r] of [[-50, -20, 50], [0, -45, 55], [50, -20, 50], [-40, 30, 45], [40, 30, 45], [0, 20, 50]]) { ctx.moveTo(dx + r, dy); ctx.arc(dx, dy, r, 0, TAU); } ctx.fillStyle = C.pink; ctx.fill();
      for (const [dx, dy, r] of [[-50, -20, 50], [0, -45, 55], [50, -20, 50], [-40, 30, 45], [40, 30, 45]]) { ctx.beginPath(); ctx.arc(dx, dy, r, Math.PI * 1.0, Math.PI * 1.9); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke(); }
      line([[0, -90], [0, 70]], '#C9558A', 6); break; }
    case 'clock': { circle(0, 0, 95, C.white, C.ink, lw); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line([[Math.sin(a) * 75, -Math.cos(a) * 75], [Math.sin(a) * 85, -Math.cos(a) * 85]], C.ink, 5); }
      const p = o.p ?? t * 0.2; line([[0, 0], [Math.sin(p * TAU) * 65, -Math.cos(p * TAU) * 65]], C.red, 8); line([[0, 0], [Math.sin(p * TAU / 12) * 45, -Math.cos(p * TAU / 12) * 45]], C.ink, 10); circle(0, 0, 9, C.ink); break; }
    case 'coin': { ell(0, 8, 90, 90, C.yellowDark, 0, C.ink, lw); circle(0, 0, 90, C.yellow, C.ink, lw); circle(0, 0, 62, null, C.yellowDark, 6); text(o.label || '$', 0, 4, 80, C.yellowDark); break; }
    case 'money': { for (const k of [1, 0]) { rr(-110 + k * 14, -60 - k * 14, 220, 120, 12); fo(k ? '#9ED39A' : '#7BC47F', lw); } circle(0, -0, 34, '#5AA75F', C.ink, 4); text(o.label || '$', 0, 2, 44, C.white); break; }
    case 'phone': { rr(-62, -115, 124, 230, 22); fo(C.ink, 0); rr(-50, -98, 100, 185, 12); fo(o.screen || '#9FD6F2', 0); circle(0, 100, 6, C.grey); break; }
    case 'book': { ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(-60, -90, -120, -70); ctx.lineTo(-120, 70); ctx.quadraticCurveTo(-60, 50, 0, 80); ctx.quadraticCurveTo(60, 50, 120, 70); ctx.lineTo(120, -70); ctx.quadraticCurveTo(60, -90, 0, -60); ctx.closePath(); fo(C.white, lw); line([[0, -60], [0, 80]], C.ink, lw);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line([[s * 25, -35 + i * 24], [s * 95, -45 + i * 24]], C.grey, 5); break; }
    case 'rocket': { const fl = 1 + Math.sin(t * 20) * 0.15; ctx.save(); ctx.scale(1, fl); flame(0, 120, 0.5, C.orange, 0); ctx.restore();
      ctx.beginPath(); ctx.moveTo(0, -120); ctx.quadraticCurveTo(60, -60, 45, 80); ctx.lineTo(-45, 80); ctx.quadraticCurveTo(-60, -60, 0, -120); fo(C.white, lw); circle(0, -20, 24, C.sky, C.ink, lw);
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 42, 20); ctx.lineTo(s * 80, 95); ctx.lineTo(s * 42, 85); ctx.closePath(); fo(C.red, lw); } break; }
    case 'tree': { rr(-18, 10, 36, 100, 8); fo(C.brown, lw); ctx.beginPath(); for (const [dx, dy, r] of [[0, -60, 70], [-55, -10, 55], [55, -10, 55], [0, -10, 60]]) { ctx.moveTo(dx + r, dy); ctx.arc(dx, dy, r, 0, TAU); } fo(C.green, 0);
      for (const [dx, dy, r] of [[0, -60, 70], [-55, -10, 55], [55, -10, 55]]) { ctx.beginPath(); ctx.arc(dx, dy, r, Math.PI * 0.9, Math.PI * 2.1); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke(); } break; }
    case 'atom': { for (let k = 0; k < 3; k++) ell(0, 0, 110, 38, null, k * Math.PI / 3, C.blue, 8); circle(0, 0, 22, C.red, C.ink, 5);
      for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1, r0 = k * Math.PI / 3, ex = Math.cos(a) * 110, ey = Math.sin(a) * 38; circle(ex * Math.cos(r0) - ey * Math.sin(r0), ex * Math.sin(r0) + ey * Math.cos(r0), 12, C.yellow, C.ink, 4); } break; }
    case 'magnifier': { line([[50, 50], [115, 115]], C.brown, 26); circle(0, 0, 75, 'rgba(216,240,251,0.85)', C.ink, lw * 1.5); ell(-25, -25, 14, 24, 'rgba(255,255,255,0.8)', 0.7); break; }
    case 'gear': { ctx.save(); ctx.rotate(t); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a0 = i / 10 * TAU; ctx.lineTo(Math.cos(a0) * 100, Math.sin(a0) * 100); ctx.lineTo(Math.cos(a0 + 0.25) * 100, Math.sin(a0 + 0.25) * 100); ctx.lineTo(Math.cos(a0 + 0.32) * 75, Math.sin(a0 + 0.32) * 75); ctx.lineTo(Math.cos(a0 + 0.56) * 75, Math.sin(a0 + 0.56) * 75); } ctx.closePath(); fo(C.grey, lw); circle(0, 0, 30, C.white, C.ink, lw); ctx.restore(); break; }
    case 'star': { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 42 : 100; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); fo(C.yellow, lw); break; }
    case 'house': { rr(-90, -20, 180, 120, 6); fo(C.white, lw); ctx.beginPath(); ctx.moveTo(-120, -10); ctx.lineTo(0, -110); ctx.lineTo(120, -10); ctx.closePath(); fo(C.red, lw); rr(-25, 30, 50, 70, 4); fo(C.brown, lw); rr(40, 10, 34, 34, 4); fo(C.sky, 5); break; }
    case 'car': { rr(-130, -20, 260, 70, 24); fo(C.red, lw); ctx.beginPath(); ctx.moveTo(-70, -20); ctx.lineTo(-40, -75); ctx.lineTo(50, -75); ctx.lineTo(85, -20); ctx.closePath(); fo(C.red, lw); rr(-35, -65, 50, 40, 6); fo(C.sky, 4); for (const s of [-1, 1]) { circle(s * 75, 55, 32, C.ink); circle(s * 75, 55, 12, C.grey); } break; }
    case 'battery': { const lv = clamp(o.level ?? 0.7); rr(-70, -110, 140, 220, 18); fo(C.white, lw); rr(-28, -128, 56, 20, 6); fo(C.ink, 0); rr(-52, 92 - 184 * lv, 104, 184 * lv, 10); fo(lv < 0.25 ? C.red : C.green, 0); break; }
    case 'bolt': { ctx.beginPath(); ctx.moveTo(15, -120); ctx.lineTo(-60, 15); ctx.lineTo(0, 15); ctx.lineTo(-20, 120); ctx.lineTo(70, -25); ctx.lineTo(12, -25); ctx.closePath(); fo(C.yellow, lw); break; }
    case 'apple': case 'food': { ctx.beginPath(); ctx.moveTo(0, -55); ctx.bezierCurveTo(-110, -100, -110, 60, -20, 90); ctx.quadraticCurveTo(0, 80, 20, 90); ctx.bezierCurveTo(110, 60, 110, -100, 0, -55); fo(C.red, lw); line([[0, -55], [8, -95]], C.brown, 9); ell(30, -90, 26, 12, C.green, -0.5, C.ink, 4); ell(-40, -20, 12, 22, 'rgba(255,255,255,0.5)', 0.4); break; }
    case 'eye': { ctx.beginPath(); ctx.moveTo(-120, 0); ctx.quadraticCurveTo(0, -110, 120, 0); ctx.quadraticCurveTo(0, 110, -120, 0); fo(C.white, lw); circle(0, 0, 45, C.blue, C.ink, 5); circle(0, 0, 20, C.ink); circle(12, -12, 8, C.white); break; }
    case 'thermometer': { const lv = clamp(o.level ?? 0.6); rr(-26, -120, 52, 190, 26); fo(C.white, lw); circle(0, 85, 42, C.red, C.ink, lw); rr(-12, 70 - 170 * lv, 24, 170 * lv + 10, 12); fo(C.red, 0); break; }
    case 'virus': { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.5; line([[Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a) * 100, Math.sin(a) * 100]], C.ink, 8); circle(Math.cos(a) * 104, Math.sin(a) * 104, 14, C.red, C.ink, 4); } circle(0, 0, 70, C.green, C.ink, lw); circle(-20, -15, 12, C.greenDark); circle(22, 18, 9, C.greenDark); break; }
    case 'molecule': { const pts = [[-70, 30], [0, -40], [70, 30], [0, 90]]; for (const p of pts.slice(1)) line([[0, -40], p], C.ink, 10); [[C.red, 34], [C.blue, 44], [C.red, 34], [C.white, 26]].forEach(([c, r], i) => circle(pts[i][0], pts[i][1], r, c, C.ink, 5)); break; }
    case 'question': case 'exclaim': case 'check': case 'cross': { const col = { question: C.blue, exclaim: C.orange, check: C.green, cross: C.red }[name]; circle(0, 0, 85, col, C.ink, lw);
      if (name === 'check') line([[-38, 2], [-10, 32], [42, -28]], C.white, 20); else if (name === 'cross') { line([[-32, -32], [32, 32]], C.white, 20); line([[32, -32], [-32, 32]], C.white, 20); } else text(name === 'question' ? '?' : '!', 0, 6, 120, C.white); break; }
    case 'plane': { ctx.beginPath(); ctx.moveTo(-130, 0); ctx.quadraticCurveTo(-120, -22, -60, -22); ctx.lineTo(110, -22); ctx.quadraticCurveTo(140, -10, 110, 20); ctx.lineTo(-60, 20); ctx.quadraticCurveTo(-120, 20, -130, 0); fo(C.white, lw);
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-60, 90); ctx.lineTo(-20, 90); ctx.lineTo(40, 0); ctx.closePath(); fo(C.blue, lw); ctx.beginPath(); ctx.moveTo(-110, -15); ctx.lineTo(-135, -70); ctx.lineTo(-100, -70); ctx.lineTo(-75, -20); ctx.closePath(); fo(C.blue, lw); break; }
    case 'wifi': { for (let i = 3; i >= 1; i--) { ctx.beginPath(); ctx.arc(0, 60, i * 45, Math.PI * 1.25, Math.PI * 1.75); ctx.strokeStyle = C.blue; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.stroke(); } circle(0, 60, 16, C.blue); break; }
    case 'lock': { ctx.beginPath(); ctx.arc(0, -30, 50, Math.PI, TAU); ctx.strokeStyle = C.ink; ctx.lineWidth = 22; ctx.stroke(); rr(-80, -30, 160, 130, 20); fo(C.yellow, lw); circle(0, 25, 16, C.ink); break; }
    default: circle(0, 0, 80, C.greyLight, C.ink, lw); text('?', 0, 6, 90, C.ink);
  }
  ctx.restore();
}
function cloud(x, y, s = 1, lw = OUT) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); for (const [dx, dy, r] of [[-70, 10, 50], [-15, -25, 65], [55, 0, 55], [0, 25, 50]]) { ctx.moveTo(dx + r, dy); ctx.arc(dx, dy, r, 0, TAU); } ctx.fillStyle = C.white; ctx.fill(); ctx.restore(); }
function drop(x, y, s, lw) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, -110); ctx.bezierCurveTo(30, -50, 80, -10, 80, 35); ctx.arc(0, 35, 80, 0, Math.PI); ctx.bezierCurveTo(-80, -10, -30, -50, 0, -110); fo(C.blue, lw); ell(-35, 30, 12, 24, 'rgba(255,255,255,0.6)', 0.3); ctx.restore(); }
function flame(x, y, s, col, lw) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, -120); ctx.bezierCurveTo(70, -40, 90, 20, 60, 70); ctx.quadraticCurveTo(0, 110, -60, 70); ctx.bezierCurveTo(-90, 20, -40, -20, -20, -60); ctx.quadraticCurveTo(-5, -30, 0, -120); fo(col, lw); ctx.restore(); }

// ═════════════════════════ TEXT & CARDS ═════════════════════════
/** rounded pill label. o = { bg, fg, size (56), sc (pop scale), outline (true) } */
export function label(txt, x, y, o = {}) {
  const sc = o.sc ?? 1; if (sc <= 0.001) return; const size = o.size || 56;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = font(size); const w = ctx.measureText(txt).width + size * 1.1, h = size * 1.6;
  rr(-w / 2 + 6, -h / 2 + 8, w, h, h / 2); fo('rgba(0,0,0,0.18)', 0); rr(-w / 2, -h / 2, w, h, h / 2); fo(o.bg || C.white, o.outline === false ? 0 : OUT);
  text(txt, 0, size * 0.05, size, o.fg || C.ink); ctx.restore();
}
/** word-wrap helper: splits text into lines no wider than maxW at this size */
export function wrap(txt, size, maxW) { ctx.font = font(size); const out = []; let cur = ''; for (const w of txt.split(/\s+/)) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; } if (cur) out.push(cur); return out; }
/** the topic card (intro reveal): big yellow card, up to 3 wrapped lines, optional icon drawn above-left. sc = pop */
export function titleCard(txt, x, y, sc = 1, o = {}) {
  if (sc <= 0.001) return; const size = o.size || 84, lines = wrap(txt, size, 820), lh = size * 1.15, h = lines.length * lh + 90, w = 920;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(o.rot ?? -0.02);
  rr(-w / 2 + 10, -h / 2 + 14, w, h, 40); fo('rgba(0,0,0,0.2)', 0); rr(-w / 2, -h / 2, w, h, 40); fo(o.bg || C.yellow, OUT * 1.3);
  if (o.kicker) { label(o.kicker, -w / 2 + 170, -h / 2, { size: 40, bg: C.ink, fg: C.white, outline: false }); }
  lines.forEach((l, i) => text(l, 0, -((lines.length - 1) * lh) / 2 + i * lh + 6, size, C.ink));
  ctx.restore();
}
/** a fact card: a BIG number/word and a small line under it */
export function factCard(big, small, x, y, sc = 1, o = {}) {
  if (sc <= 0.001) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  const w = o.w || 700, h = small ? 300 : 220; rr(-w / 2 + 8, -h / 2 + 12, w, h, 36); fo('rgba(0,0,0,0.18)', 0); rr(-w / 2, -h / 2, w, h, 36); fo(o.bg || C.white, OUT);
  bigText(big, 0, small ? -45 : 0, o.size || 120, o.color || C.yellow, { maxW: w - 60 }); if (small) text(small, 0, 85, 48, C.ink);
  ctx.restore();
}
/** speech bubble with text (tail toward tx, ty) */
export function speech(txt, x, y, sc = 1, tx = x - 80, ty = y + 140, o = {}) {
  if (sc <= 0.001) return; const size = o.size || 54, lines = wrap(txt, size, o.maxW || 520), lh = size * 1.2, w = Math.max(...lines.map((l) => (ctx.font = font(size), ctx.measureText(l).width))) + 80, h = lines.length * lh + 60;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.beginPath(); ctx.moveTo(-30, h / 2 - 10); ctx.lineTo((tx - x) / sc, (ty - y) / sc); ctx.lineTo(30, h / 2 - 10); ctx.closePath(); fo(C.white, OUT);
  rr(-w / 2, -h / 2, w, h, 40); fo(C.white, OUT); ctx.fillStyle = C.white; ctx.fillRect(-36, h / 2 - 16, 72, 12);
  lines.forEach((l, i) => text(l, 0, -((lines.length - 1) * lh) / 2 + i * lh + 4, size, C.ink)); ctx.restore();
}
/** thought bubble with any drawing inside (inner(x, y)) */
export function thought(x, y, s, inner, tx, ty) {
  if (s <= 0.001) return; circle(tx, ty, 14 * s, C.white, C.ink, 5); circle(lerp(tx, x, 0.45), lerp(ty, y, 0.45) + 20 * s, 24 * s, C.white, C.ink, 5);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); for (const [dx, dy, r] of [[-95, 10, 85], [0, -35, 105], [100, 5, 90], [0, 50, 95]]) { ctx.moveTo(dx + r, dy); ctx.arc(dx, dy, r, 0, TAU); } fo(C.white, 0);
  for (const [dx, dy, r] of [[-95, 10, 85], [0, -35, 105], [100, 5, 90], [0, 50, 95]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke(); }
  ctx.beginPath(); for (const [dx, dy, r] of [[-95, 10, 85], [0, -35, 105], [100, 5, 90], [0, 50, 95]]) { ctx.moveTo(dx + r - 3, dy); ctx.arc(dx, dy, r - 3, 0, TAU); } fo(C.white, 0);
  ctx.restore(); if (inner) inner(x, y);
}
/** checklist: items appear one by one (p0, p1 ... are pop scales from the shot) */
export function list(items, x, y, pops, o = {}) {
  const size = o.size || 58, gap = o.gap || 130;
  items.forEach((it, i) => { const sc = pops[i] ?? 0; if (sc <= 0.001) return; ctx.save(); ctx.translate(x, y + i * gap); ctx.scale(sc, sc);
    rr(-20, -55, o.w || 820, 110, 28); fo(C.white, OUT); icon(o.mark || 'check', 45, 0, 0.42); text(it, 110, 2, size, C.ink, 'left'); ctx.restore(); });
}

// ═════════════════════════ DIAGRAM PIECES ═════════════════════════
/** arrow drawing itself from (x1,y1) to (x2,y2): p 0..1 progress. o = { color, w, bend (px, curve sideways), head } */
export function arrow(x1, y1, x2, y2, p = 1, o = {}) {
  if (p <= 0.001) return; const col = o.color || C.ink, w = o.w || 16, bend = o.bend || 0;
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend / Math.hypot(x2 - x1, y2 - y1 || 1), my = (y1 + y2) / 2 + (x2 - x1) * bend / Math.hypot(x2 - x1 || 1, y2 - y1);
  const q = (u) => [(1 - u) ** 2 * x1 + 2 * (1 - u) * u * mx + u * u * x2, (1 - u) ** 2 * y1 + 2 * (1 - u) * u * my + u * u * y2];
  const pts = []; for (let i = 0; i <= 30; i++) pts.push(q(p * i / 30)); line(pts, col, w);
  if (o.head !== false) { const [ex, ey] = q(p), [px, py] = q(Math.max(0, p - 0.03)), a = Math.atan2(ey - py, ex - px), hs = w * 2.6;
    ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * hs * 0.4, ey + Math.sin(a) * hs * 0.4); ctx.lineTo(ex + Math.cos(a + 2.5) * hs, ey + Math.sin(a + 2.5) * hs); ctx.lineTo(ex + Math.cos(a - 2.5) * hs, ey + Math.sin(a - 2.5) * hs); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
}
/** a travelling wave (light, sound) from (x1,y1) to (x2,y2): p progress, o = { amp, len (wavelength px), color, w, phase } */
export function wave(x1, y1, x2, y2, p = 1, o = {}) {
  if (p <= 0.001) return; const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1), amp = o.amp ?? 30, wl = o.len ?? 120, ph = o.phase || 0;
  ctx.save(); ctx.translate(x1, y1); ctx.rotate(a); ctx.beginPath(); for (let s = 0; s <= L * p; s += 4) ctx.lineTo(s, Math.sin((s / wl) * TAU - ph) * amp);
  ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = o.w || 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
/** bar chart: items [{ label, value, color }] growing with p (0..1); max = top of the scale */
export function bars(items, x, y, w, h, p = 1, o = {}) {
  const n = items.length, bw = w / n * 0.62, max = o.max || Math.max(...items.map((i) => i.value));
  line([[x, y], [x + w, y]], C.ink, OUT);
  items.forEach((it, i) => { const bx = x + (i + 0.5) * w / n - bw / 2, bh = h * it.value / max * eo(clamp(p * n - i * 0.6)); if (bh > 1) { rr(bx, y - bh, bw, bh, [16, 16, 0, 0]); fo(it.color || C.blue, OUT); }
    text(it.label, bx + bw / 2, y + 50, o.size || 44, o.labelColor || C.ink); if (bh > 40 && o.values !== false) text(it.show ?? String(it.value), bx + bw / 2, y - bh - 40, o.size || 44, o.labelColor || C.ink); });
}
/** progress ring (p 0..1) with text in the middle */
export function ring(x, y, r, p, color = C.green, txt = '') { circle(x, y, r, C.white, C.ink, OUT); ctx.beginPath(); ctx.arc(x, y, r - 22, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p)); ctx.strokeStyle = color; ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.stroke(); if (txt) text(txt, x, y + 4, r * 0.5, C.ink); }
/** emphasis burst: short rays around (x, y), p 0..1 */
export function burst(x, y, r, p, color = C.yellow) { if (p <= 0 || p >= 1) return; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r1 = r * (0.8 + 0.5 * eo(p)), r2 = r1 + 60 * (1 - p); line([[x + Math.cos(a) * r1, y + Math.sin(a) * r1], [x + Math.cos(a) * r2, y + Math.sin(a) * r2]], color, 12 * (1 - p) + 2); } }
/** drifting particles in a box (molecules, dust, cells): n dots, radius r, coloured */
export function particles(n, x, y, w, h, t, o = {}) { for (let i = 0; i < n; i++) { const px = x + ((rnd(i) * w + Math.sin(t * (0.6 + rnd(i + 3)) + i) * 30) % w + w) % w, py = y + ((rnd(i + 7) * h + Math.cos(t * (0.5 + rnd(i + 5)) + i) * 30) % h + h) % h; circle(px, py, o.r || 14, (o.colors || [C.blue])[i % (o.colors || [C.blue]).length], o.outline === false ? null : C.ink, 4); } }
/** soft glow blob */
export function glow(x, y, r, color = C.yellow, a = 0.5) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
/** circular wipe transition helper: call at the START of a shot's draw to reveal it from a growing circle (p 0..1) */
export function wipeIn(p, x = 540, y = 900) { if (p >= 1) return; ctx.beginPath(); ctx.arc(x, y, 1400 * eio(p) + 1, 0, TAU); ctx.clip(); }

// ═════════════════════════ GAGS + ACTION FX (the host acting, things going bang) ═════════════════════════
/** comic explosion: jagged star + flash ring + optional word ("BOOM!"). p 0..1 over its life (~0.7 s). o = { r, word, color } */
export function boom(x, y, p, o = {}) {
  if (p <= 0 || p >= 1) return; const R = (o.r || 260) * eob(clamp(p * 2.2)), fade = 1 - seg(p, 0.6, 1);
  ctx.save(); ctx.globalAlpha = fade;
  glow(x, y, R * 1.6, 'rgba(255,210,63,0.9)', 0.6);
  for (const [k, col] of [[1, C.orange], [0.72, C.yellow], [0.42, C.white]]) {
    ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + k, rr2 = R * k * (i % 2 ? 0.62 : 1); ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.closePath(); fo(col, k === 1 ? OUT : 0);
  }
  if (o.word) bigText(o.word, x, y - 10, (o.size || 120), C.red, { rot: -0.08, sc: eob(clamp(p * 3)) });
  ctx.restore();
}
/** smoke puffs rising and fading: p 0..1. o = { n, r, spread, color, rise } */
export function smoke(x, y, p, o = {}) {
  if (p <= 0 || p >= 1) return; const n = o.n || 7, R = o.r || 70;
  ctx.save(); ctx.globalAlpha = (1 - p) * 0.9;
  for (let i = 0; i < n; i++) { const a = rnd(i + 3) * TAU, d = (o.spread || 160) * eo(p) * (0.5 + rnd(i)), r = R * (0.6 + rnd(i + 9) * 0.6) * (0.6 + p);
    circle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - (o.rise ?? 120) * p, r, o.color || '#B9B6C2', C.ink, 4); }
  ctx.restore();
}
/** dizzy stars at (x, y) for props / other characters. For the HOST use host({ dizzy: true }): drawn after the body, so never hidden */
export function dizzy(x, y, t, s = 1) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; ctx.save(); ctx.translate(x + Math.cos(a) * 90 * s, y + Math.sin(a) * 26 * s); ctx.scale(0.26 * s, 0.26 * s); icon('star', 0, 0, 1); ctx.restore(); } }
/** speed lines behind something moving toward `dir` (1 = moving right, -1 = left): p 0..1 strength */
export function speedLines(x, y, dir, p = 1, o = {}) { if (p <= 0) return; const n = o.n || 5, len = (o.len || 180) * p; for (let i = 0; i < n; i++) { const yy = y + (i - (n - 1) / 2) * (o.gap || 38), xx = x - dir * (40 + rnd(i) * 60); line([[xx, yy], [xx - dir * len * (0.6 + rnd(i + 4) * 0.4), yy]], o.color || C.ink, o.w || 9); } }
/** a falling sweat drop at (x, y). For the HOST use host({ sweat: true }): drawn after the body, so never hidden */
export function sweat(x, y, t, s = 1) { const k = (t % 0.9) / 0.9; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x, y + k * 50 * s); ctx.scale(0.22 * s, 0.22 * s); icon('drop', 0, 0, 1); ctx.restore(); }
/** electric spark between two points (spark plug, static), flickers with t */
export function spark(x1, y1, x2, y2, t, o = {}) {
  const n = 6, pts = []; for (let i = 0; i <= n; i++) { const u = i / n, j = i === 0 || i === n ? 0 : (rnd(i + Math.floor(t * 20) * 7) - 0.5) * (o.jag || 40); pts.push([lerp(x1, x2, u) + j, lerp(y1, y2, u) + j * 0.3]); }
  glow((x1 + x2) / 2, (y1 + y2) / 2, o.r || 90, 'rgba(120,200,255,0.9)', 0.8); line(pts, C.white, (o.w || 10) + 8); line(pts, '#8FD3FF', o.w || 10);
}
/** screen shake: call FIRST in a shot's draw (it moves everything after it). Decays over dur from `at`. */
export function shake(lt, at, dur = 0.4, amp = 22) { if (lt < at || lt > at + dur) return; const k = 1 - (lt - at) / dur; ctx.translate(Math.sin(lt * 90) * amp * k, Math.cos(lt * 77) * amp * k * 0.7); }

// ═════════════════════════ CALL-TO-ACTION BUTTONS (outro) ═════════════════════════
export function likeBtn(x, y, sc = 1, on = false) { if (sc <= 0.001) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); circle(0, 0, 95, on ? C.blue : C.white, C.ink, OUT);
  ctx.beginPath(); ctx.moveTo(-40, -5); ctx.lineTo(-10, -5); ctx.lineTo(0, -55); ctx.quadraticCurveTo(25, -55, 20, -20); ctx.lineTo(48, -20); ctx.quadraticCurveTo(62, -15, 55, 5); ctx.lineTo(40, 45); ctx.lineTo(-10, 45); ctx.lineTo(-10, -5); fo(on ? C.white : C.ink, 0); rr(-45, -8, 26, 56, 6); fo(on ? C.white : C.ink, 0); ctx.restore(); }
export function shareBtn(x, y, sc = 1, on = false) { if (sc <= 0.001) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); circle(0, 0, 95, on ? C.green : C.white, C.ink, OUT);
  const col = on ? C.white : C.ink; ctx.beginPath(); ctx.moveTo(-45, 40); ctx.quadraticCurveTo(-40, -15, 15, -15); ctx.lineTo(15, -45); ctx.lineTo(55, 0); ctx.lineTo(15, 45); ctx.lineTo(15, 15); ctx.quadraticCurveTo(-20, 12, -45, 40); fo(col, 0); ctx.restore(); }
export function commentBtn(x, y, sc = 1, on = false, t = 0) { if (sc <= 0.001) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); circle(0, 0, 95, on ? C.yellow : C.white, C.ink, OUT);
  rr(-52, -40, 104, 70, 20); fo(C.white, 6); ctx.beginPath(); ctx.moveTo(-25, 28); ctx.lineTo(-35, 52); ctx.lineTo(0, 28); fo(C.white, 6); ctx.fillStyle = C.white; ctx.fillRect(-28, 22, 26, 10);
  for (let i = 0; i < 3; i++) circle(-24 + i * 24, -5 - (on ? Math.max(0, Math.sin(t * 8 - i)) * 8 : 0), 7, C.ink); ctx.restore(); }
/** red SUBSCRIBE pill (turns grey "SUBSCRIBED" when pressed), bell rings when bell 0..1 */
export function subscribeBtn(x, y, sc = 1, pressed = 0, bell = 0, o = {}) { if (sc <= 0.001) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc * (1 - 0.08 * Math.sin(Math.PI * clamp(pressed * 4))), sc * (1 - 0.08 * Math.sin(Math.PI * clamp(pressed * 4))));
  const on = pressed > 0.25, w = 560, h = 140; rr(-w / 2 + 8, -h / 2 + 12, w, h, 70); fo('rgba(0,0,0,0.2)', 0); rr(-w / 2, -h / 2, w, h, 70); fo(on ? '#5E6270' : C.red, OUT);
  ctx.save(); ctx.translate(-w / 2 + 85, 0); ctx.rotate(Math.sin(bell * 30) * 0.4 * (1 - bell)); ctx.beginPath(); ctx.moveTo(-32, 22); ctx.quadraticCurveTo(-30, -40, 0, -40); ctx.quadraticCurveTo(30, -40, 32, 22); ctx.closePath(); fo(C.yellow, 5); circle(0, 32, 9, C.yellow, C.ink, 4); ctx.restore();
  const lab = on ? (o.done || 'SUBSCRIBED') : (o.label || 'SUBSCRIBE'); ctx.font = font(58); const fit = Math.min(1, 380 / ctx.measureText(lab).width);
  ctx.save(); ctx.translate(40, 4); ctx.scale(fit, fit); text(lab, 0, 0, 58, C.white); ctx.restore(); ctx.restore(); }
/** a tap: a hand-cursor ring that presses at p 0..1 */
export function tap(x, y, p) { if (p <= 0 || p >= 1) return; circle(x, y, 30 + 70 * eo(p), null, `rgba(255,255,255,${1 - p})`, 10); }

// ═════════════════════════ THE FIXED SCENES ═════════════════════════
/**
 * INTRO: the host on the stage greets, then the topic card drops in on revealAt.
 * o = { t (film time), talk (0..1 from talk(t)), revealAt (shot-local s), topic (card text), kicker ('TODAY' / 'இன்று'),
 *       iconName (an ICONS name shown on the card) or iconDraw(x, y, s), mood }
 */
/** the channel name tag, banner style: dark pill · round logo · "How is" white + last word cyan · orange "தமிழ்" pill.
 *  Centred at (x, y); size = text px (64 ≈ 820 px wide); sc = pop scale. Name/tag/logo come from BRAND (lib.js). */
export function brandTag(x, y, sc = 1, o = {}) {
  if (sc <= 0.001) return; const size = o.size || 64, B = BRAND;
  const words = B.name.split(' '), last = words.pop(), head = words.length ? words.join(' ') + ' ' : '';
  ctx.font = font(size); const wHead = ctx.measureText(head).width, wLast = ctx.measureText(last).width;
  const tagSize = size * 0.62; ctx.font = font(tagSize); const wTag = B.tag ? ctx.measureText(B.tag).width + tagSize * 1.1 : 0;
  const logoR = B.logo ? size * 0.78 : 0, h = size * 1.75, pad = size * 0.5, gap = size * 0.28;
  const w = (logoR ? logoR * 2 + gap : 0) + wHead + wLast + (wTag ? gap + wTag : 0) + pad * 2 - (logoR ? size * 0.25 : 0);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  rr(-w / 2 + 6, -h / 2 + 10, w, h, h / 2); fo('rgba(0,0,0,0.25)', 0);
  rr(-w / 2, -h / 2, w, h, h / 2); fo(B.ink, OUT); ctx.save(); rr(-w / 2, -h / 2, w, h, h / 2); ctx.clip(); glow(-w / 2 + w * 0.6, 0, w * 0.35, 'rgba(95,230,245,0.22)', 1); ctx.restore();
  let cx = -w / 2 + pad - (logoR ? size * 0.25 : 0);
  if (logoR) { const lx = cx + logoR; ctx.save(); ctx.beginPath(); ctx.arc(lx, 0, logoR, 0, TAU); ctx.clip(); ctx.drawImage(B.logo, lx - logoR, -logoR, logoR * 2, logoR * 2); ctx.restore();
    circle(lx, 0, logoR, null, B.cyan, 3); cx += logoR * 2 + gap; }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(size);
  ctx.fillStyle = C.white; ctx.fillText(head, cx, size * 0.04); cx += wHead;
  ctx.save(); ctx.shadowColor = 'rgba(95,230,245,0.7)'; ctx.shadowBlur = size * 0.35; ctx.fillStyle = B.cyan; ctx.fillText(last, cx, size * 0.04); ctx.restore(); cx += wLast;
  if (wTag) { cx += gap; const th = tagSize * 1.55; rr(cx, -th / 2, wTag, th, th / 2); fo(B.tagFill, 0);
    ctx.font = font(tagSize); ctx.textAlign = 'center'; ctx.fillStyle = '#2A1500'; ctx.fillText(B.tag, cx + wTag / 2, tagSize * 0.06); }
  ctx.restore();
}

/**
 * o.quick: the host is already standing (no walk-in): use it when a HOOK comes first, so the greeting is short and snappy.
 * o.revealAt === null: no topic card here (the topic is revealed later, in the explanation, with topicReveal()).
 */
export function introScene(lt, d, o = {}) {
  const t = o.t ?? lt; bgStage(t);
  const rv = o.revealAt === null ? 1e9 : (o.revealAt ?? d * 0.5), revealed = lt >= rv, k = revealed ? eob(seg(lt, rv, rv + 0.4)) : 0;
  const walkIn = o.quick ? 1 : eo(seg(lt, 0, 0.5));
  const hx = lerp(1250, 540, walkIn);
  // shadow
  ell(hx, GROUND - 2, 150, 22, 'rgba(0,0,0,0.12)');
  host({ x: hx, y: GROUND - 10, h: 900, t, pose: walkIn < 1 ? 'idle' : revealed ? (lt < rv + 1.2 ? 'present' : 'point') : 'wave', walk: walkIn < 1 ? lt * 12 : undefined,
    mood: revealed ? (lt < rv + 0.8 ? 'wow' : 'happy') : 'happy', talk: o.talk || 0, dir: walkIn < 1 ? -1 : 0 });
  // channel name tag during the greeting (before the topic card)
  { const bin = o.quick ? eob(seg(lt, 0, 0.35)) : eob(seg(lt, 0.35, 0.8)), bout = revealed ? eio(seg(lt, rv, rv + 0.3)) : 0;
    if (bout < 1) brandTag(540, lerp(-160, 330, bin) - bout * 520, 1, { size: 70 }); }
  if (revealed) {
    const cy = lerp(-300, 330, k);
    titleCard(o.topic || 'TOPIC', 540, cy, 1, { kicker: o.kicker || 'TODAY' });
    if (o.iconName || o.iconDraw) { const s = eob(seg(lt, rv + 0.25, rv + 0.6)); if (o.iconDraw) o.iconDraw(880, cy - 150, s); else icon(o.iconName, 900, cy - 170, s * 0.75, { t, label: o.iconLabel }); }
    burst(540, 330, 300, seg(lt, rv, rv + 0.6));
  }
}
/**
 * TOPIC REVEAL overlay (call LAST in any shot's draw, normally via the reveal() helper in shots.js): the yellow topic card
 * slams in at `at` (shot-local s), holds big, then shrinks into a banner at the top and stays there for the rest of the shot.
 * o = { topic, kicker, iconName, t, hold (s big, 1.6), y (banner y, 230) }
 */
export function topicReveal(lt, at, o = {}) {
  if (lt < at) return; const t = o.t ?? lt, hold = o.hold ?? 1.6, k = eob(seg(lt, at, at + 0.4)), m = eio(seg(lt, at + hold, at + hold + 0.5));
  const y = lerp(lerp(-300, 560, k), o.y ?? 230, m), sc = lerp(1, 0.62, m);
  if (m < 1) { ctx.save(); ctx.globalAlpha = 0.35 * (1 - m) * k; ctx.fillStyle = C.ink; ctx.fillRect(-400, -400, W + 800, H + 800); ctx.restore(); }
  ctx.save(); ctx.translate(540, y); ctx.scale(sc, sc);
  titleCard(o.topic || 'TOPIC', 0, 0, 1, { kicker: o.kicker });
  if (o.iconName) icon(o.iconName, 360, -170, eob(seg(lt, at + 0.25, at + 0.6)) * 0.7, { t });
  ctx.restore();
  burst(540, 560, 320, seg(lt, at, at + 0.6));
}

/**
 * LIKE BREAK (fixed mini-scene, under 5 s, mid-video right before the big payoff): the host pops up on his stage with a
 * thumbs-up, a giant like button bounces in on the like word and gets tapped, little hearts float up.
 * o = { t, talk, likeAt (shot-local s), text (optional small label over the button, e.g. "TAP LIKE") }
 */
export function likeBreak(lt, d, o = {}) {
  const t = o.t ?? lt; bgStage(t);
  const la = o.likeAt ?? d * 0.4, inK = eob(seg(lt, 0, 0.3)), out = eio(seg(lt, d - 0.25, d));
  ell(330, GROUND - 2, 120, 18, 'rgba(0,0,0,0.12)');
  host({ x: 330, y: GROUND - 10 + (1 - inK) * 700, h: 760, t, pose: lt >= la ? 'thumbs' : 'point', mood: lt >= la ? 'happy' : 'wow', talk: o.talk || 0, dir: 1 });
  const bk = (lt < la ? 0 : eob(seg(lt, la, la + 0.35))) * (1 - out), on = lt > la + 0.45;
  likeBtn(740, 760, bk * 2.1, on); tap(760, 780, seg(lt, la + 0.3, la + 0.8));
  if (on) for (let i = 0; i < 6; i++) { const p = ((lt - la - 0.45) * 0.8 + rnd(i)) % 1; ctx.save(); ctx.globalAlpha = 1 - p; ctx.translate(640 + rnd(i + 2) * 220, 560 - p * 380); ctx.scale(0.28, 0.28); icon('heart', 0, 0, 1, { t }); ctx.restore(); }
  if (o.text) label(o.text, 740, 1080, { sc: bk, size: 54, bg: C.blue, fg: C.white });
  brandTag(540, 175, eob(seg(lt, 0.1, 0.45)) * (1 - out), { size: 46 });
}

/**
 * OUTRO: the host comes back and asks for like / share / subscribe / comment; each button pops (and lights up) on its word.
 * o = { t, talk, likeAt, shareAt, subAt, commentAt (shot-local s; usually Wd(...) - shot start), handle ('@yourchannel') }
 */
export function outroScene(lt, d, o = {}) {
  const t = o.t ?? lt; bgStage(t);
  const inK = eob(seg(lt, 0, 0.45)), at = (k) => o[k] ?? 1e9;
  const pose = lt >= at('commentAt') ? (lt > at('commentAt') + 1.4 ? 'wave' : 'point') : lt >= at('subAt') ? 'pointUp' : lt >= at('shareAt') ? 'point' : lt >= at('likeAt') ? 'thumbs' : 'present';
  ell(540, GROUND - 2, 140, 20, 'rgba(0,0,0,0.12)');
  host({ x: 540, y: GROUND - 10 + (1 - inK) * 900, h: 820, t, pose, mood: lt >= at('subAt') ? 'happy' : 'smile', talk: o.talk || 0 });
  const pp = (k) => (lt < at(k) ? 0 : eob(seg(lt, at(k), at(k) + 0.35)));
  likeBtn(190, 600, pp('likeAt'), lt > at('likeAt') + 0.3); tap(190, 600, seg(lt, at('likeAt') + 0.2, at('likeAt') + 0.7));
  shareBtn(890, 600, pp('shareAt'), lt > at('shareAt') + 0.3); tap(890, 600, seg(lt, at('shareAt') + 0.2, at('shareAt') + 0.7));
  brandTag(540, 175, eob(seg(lt, 0.15, 0.55)), { size: 52 });
  subscribeBtn(540, o.handle ? 400 : 340, pp('subAt'), seg(lt, at('subAt') + 0.5, at('subAt') + 1.3), seg(lt, at('subAt') + 0.9, at('subAt') + 2), o);
  commentBtn(890, 900, pp('commentAt'), lt > at('commentAt') + 0.3, t);
  if (o.handle) label(o.handle, 540, 268, { sc: eob(seg(lt, 0.3, 0.7)), size: 36, bg: C.ink, fg: C.white, outline: false });
}
