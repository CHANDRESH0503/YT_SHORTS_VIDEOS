// HOW DOES A MILK PACKET REACH THE SHOP? (Tamil). New fast structure: hook → stakes → 3 steps → surprise → loop line.
// One long side-view strip: village (cow, society, chiller) → road (tanker) → dairy plant (separator, standardising tank,
// pasteurizer, packing machine, conveyor, cold room) → corner shop at dawn. Fast whip glides between stations.
// The loop: the last frame is the first frame (packets raining off the conveyor, the host juggling), no fades.
import { ctx, setCtx, W, H, C, TAU, clamp, lerp, seg, eo, eio, eob, pop, rnd, rr, circle, ell, line, fo, CAM, layer, BRAND, font } from './core/lib.js';
import { L, Le, Wn, T } from './core/timing.js';
import * as K from './core/kit.js';
import * as F from './core/fx.js';
import { callout, chip } from './core/ui.js';

const G = K.GROUND, PI = Math.PI;
// station x positions (world)
const RD = 1400;   // extra road so the tanker drive is longer
const COW = 250, SOC = 1000, CHL = 1700, TK0 = 2650, DX0 = 3350 + RD, SEP = 3950 + RD, STD = 4700 + RD, PAST = 5550 + RD, PACK = 6250 + RD, CONV1 = 6820 + RD, CRATE = 6930 + RD, COLD = 7250 + RD, DX1 = 7450 + RD, SHOP = 8500 + RD;
const HOOK = { x: PACK + 470, y: 800, z: 0.74 };

// ───────────── channel banner (painted once) ─────────────
let POSTER = null;
function buildPoster() {
  POSTER = F.blurred(700, 400, (g) => {
    const keep = ctx; setCtx(g);
    rr(20, 20, 660, 360, 22); { const bg = g.createLinearGradient(0, 20, 0, 380); bg.addColorStop(0, '#0C2A30'); bg.addColorStop(1, '#061619'); fo(bg, 8, '#11171A'); }
    g.save(); rr(20, 20, 660, 360, 22); g.clip(); const gl = g.createRadialGradient(400, 190, 10, 400, 190, 330); gl.addColorStop(0, 'rgba(95,230,245,0.18)'); gl.addColorStop(1, 'rgba(95,230,245,0)'); g.fillStyle = gl; g.fillRect(20, 20, 660, 360); g.restore();
    if (BRAND.logo) { g.save(); g.beginPath(); g.arc(110, 200, 66, 0, TAU); g.clip(); g.drawImage(BRAND.logo, 44, 134, 132, 132); g.restore(); circle(110, 200, 66, null, '#5FE6F5', 5); }
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '900 74px Inter, NotoTamil';
    const ty = BRAND.tag ? 150 : 200;
    const nw = BRAND.name.split(' '), last = nw.pop(), head = nw.length ? nw.join(' ') + ' ' : '';
    { const fit = 455 / g.measureText(head + last).width; if (fit < 1) g.font = `900 ${Math.floor(74 * fit)}px Inter, NotoTamil`; }
    g.fillStyle = '#F4F7F8'; g.fillText(head, 205, ty); const w1 = g.measureText(head).width;
    g.save(); g.shadowColor = 'rgba(95,230,245,0.85)'; g.shadowBlur = 24; g.fillStyle = '#5FE6F5'; g.fillText(last, 205 + w1, ty); g.restore();
    if (BRAND.tag) { rr(205, 212, 190, 76, 38); { const tg = g.createLinearGradient(0, 212, 0, 288); tg.addColorStop(0, '#FFC85C'); tg.addColorStop(1, '#F59E1B'); fo(tg, 0); }
      g.font = '900 46px Inter, NotoTamil'; g.textAlign = 'center'; g.fillStyle = '#2A1500'; g.fillText(BRAND.tag, 300, 254); }
    setCtx(keep);
  }, 1.2);
}
const viewX = (m = 300) => [CAM.x - 540 / CAM.z - m, CAM.x + 540 / CAM.z + m];
const vis = (x0, x1) => { const [a, b] = viewX(200); return x1 > a && x0 < b; };
/** a sign board sized to its text (never lets the words run past the edge) */
function board(txt, cx, cy, size, bg, fg, h, edge) {
  ctx.font = font(size, 900); const w = Math.max(h * 2.4, ctx.measureText(txt).width + size * 1.6);
  rr(cx - w / 2, cy - h / 2, w, h, 12); fo(bg, 6, edge); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, cy + size * 0.04);
}

// ───────────── background: dawn sky, far hills, coconut palms (parallax) ─────────────
function background(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6FA6D6'); g.addColorStop(0.5, '#BFD9EA'); g.addColorStop(0.85, '#F7DDB8'); g.addColorStop(1, '#F4C99A'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const lay = (f, fn) => layer(f, () => { const z = Math.pow(CAM.z, f), cx = lerp(540, CAM.x, f); fn(cx - 560 / z - 300, cx + 560 / z + 300); });
  const ridge = (a, b, base, amp, fq, seed, col) => { ctx.beginPath(); ctx.moveTo(a, 9000); for (let x = a; x <= b + 40; x += 40) ctx.lineTo(x, base - amp * (0.6 * Math.sin(x * fq + seed) + 0.4 * Math.sin(x * fq * 2.7 + seed * 2))); ctx.lineTo(b + 40, 9000); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  lay(0.15, (a, b) => ridge(a, b, 1150, 160, 0.0014, 1.1, '#A7BFCC'));
  lay(0.3, (a, b) => ridge(a, b, 1280, 120, 0.0022, 3.3, '#86A79A'));
  lay(0.45, (a, b) => { for (let k = Math.floor(a / 300); k < b / 300; k++) { if (rnd(k + 3) < 0.4) continue; const x = k * 300 + rnd(k) * 160, y = 1330, h = 380 + rnd(k + 1) * 220, bend = (rnd(k + 2) - 0.5) * 80;
    ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x + bend * 0.3, y - h / 2, x + bend, y - h); ctx.lineTo(x + bend + 8, y - h); ctx.quadraticCurveTo(x + bend * 0.3 + 10, y - h / 2, x + 8, y); ctx.closePath(); ctx.fillStyle = 'rgba(96,110,96,0.8)'; ctx.fill();
    for (let j = 0; j < 7; j++) { const an = -PI / 2 + (j - 3) * 0.48; ctx.beginPath(); ctx.moveTo(x + bend, y - h); ctx.quadraticCurveTo(x + bend + Math.cos(an) * 90, y - h + Math.sin(an) * 60 - 20, x + bend + Math.cos(an) * 170, y - h + Math.sin(an) * 40 + 60); ctx.strokeStyle = 'rgba(84,118,88,0.85)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.stroke(); } } });
}

// ───────────── props ─────────────
function can(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-56, -120); ctx.quadraticCurveTo(-56, -150, -30, -165); ctx.lineTo(-26, -195); ctx.lineTo(26, -195); ctx.lineTo(30, -165); ctx.quadraticCurveTo(56, -150, 56, -120); ctx.lineTo(50, 0); ctx.closePath(); fo(F.metal(-56, 0, 56, 0, 'alu'), 5);
  rr(-34, -214, 68, 22, 7); fo(F.metal(-34, 0, 34, 0, 'steel'), 4); line([[-56, -88], [56, -88]], 'rgba(0,0,0,0.22)', 5); ell(-24, -110, 8, 40, 'rgba(255,255,255,0.45)');
  ctx.restore();
}
/** a milk pouch: centre (x, y), s scale, rot, col = band colour */
function pouch(x, y, s = 1, rot = 0, col = '#2F6FD6', a = 1) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const w = 66, h = 92; ctx.beginPath(); ctx.moveTo(-w, -h); for (let k = 0; k <= 10; k++) ctx.lineTo(-w + k * w / 5, -h - (k % 2 ? 8 : 0)); ctx.quadraticCurveTo(w + 14, 0, w, h); for (let k = 10; k >= 0; k--) ctx.lineTo(-w + k * w / 5, h + (k % 2 ? 8 : 0)); ctx.quadraticCurveTo(-w - 14, 0, -w, -h); ctx.closePath();
  { const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#E9EEF4'); g.addColorStop(0.45, '#FFFFFF'); g.addColorStop(1, '#D5DCE5'); fo(g, 5); }
  ctx.save(); ctx.clip(); rr(-w - 20, -h + 18, 2 * w + 40, 70, 0); ctx.fillStyle = col; ctx.fill(); rr(-w - 20, h - 40, 2 * w + 40, 22, 0); ctx.fill(); ctx.restore();
  ctx.font = font(34, 900); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('பால்', 0, -h + 54);
  ctx.beginPath(); ctx.moveTo(-w + 12, -h + 4); ctx.lineTo(w - 12, -h + 4); ctx.moveTo(-w + 12, h - 4); ctx.lineTo(w - 12, h - 4); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3; ctx.stroke();
  ell(-30, 20, 9, 42, 'rgba(255,255,255,0.8)');
  ctx.restore();
}
function cow(x, y, t) {
  F.shadow(x + 20, y + 4, 560, 0.35);
  // stick legs like the host's: thin ink lines with a small knee bend and a dark hoof
  const leg = (lx, ph, back) => { const sw = 8 * Math.sin(t * 2 + ph); line([[lx, y - 330], [lx + sw * 0.5 + 6, y - 150], [lx + sw, y - 18]], back ? '#4A4F5A' : C.ink, 15); ell(lx + sw + 10, y - 12, 26, 13, back ? '#4A4F5A' : C.ink); };
  leg(x - 150, 0, true); leg(x + 150, 1, true);
  // tail
  { const a = 0.4 * Math.sin(t * 2.3); ctx.beginPath(); ctx.moveTo(x - 230, y - 400); ctx.quadraticCurveTo(x - 300 + a * 60, y - 300, x - 280 + a * 120, y - 180); ctx.strokeStyle = C.ink; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#F4F1EA'; ctx.lineWidth = 9; ctx.stroke(); ell(x - 280 + a * 120, y - 170, 18, 30, '#3A2F28', a); }
  ell(x, y - 380, 250, 140, '#F7F4EE', 0, C.ink, 6);
  ctx.save(); ell(x, y - 380, 250, 140, null); ctx.clip(); ell(x - 90, y - 430, 90, 60, '#2E2724'); ell(x + 120, y - 330, 70, 55, '#2E2724'); ell(x - 200, y - 300, 60, 50, '#2E2724'); ctx.restore();
  ell(x + 40, y - 245, 60, 34, '#F4A6A6', 0, C.ink, 4); for (const dx of [-25, 0, 25]) rr(x + 40 + dx - 6, y - 228, 12, 26, 6), fo('#F4A6A6', 3);
  leg(x - 110, 2); leg(x + 190, 3);
  // head
  const hb = 6 * Math.sin(t * 1.3);
  ctx.save(); ctx.translate(x + 270, y - 440 + hb); ctx.rotate(0.25);
  ell(-60, -40, 40, 18, '#F7F4EE', -0.5, C.ink, 4); ell(50, -60, 36, 16, '#F7F4EE', 0.5, C.ink, 4);
  line([[-30, -70], [-50, -120]], '#E8DCC2', 12); line([[30, -70], [50, -120]], '#E8DCC2', 12);
  rr(-55, -80, 110, 170, 50); fo('#F7F4EE', 6); ell(0, 70, 60, 42, '#F2B8B0', 0, C.ink, 5); circle(-20, 72, 7, '#7A4B45'); circle(20, 72, 7, '#7A4B45');
  circle(-26, -20, 9, C.ink); circle(26, -20, 9, C.ink); circle(-23, -23, 3, '#fff'); circle(29, -23, 3, '#fff');
  ctx.restore();
}
function society(x, y) {
  F.shadow(x, y + 4, 900, 0.3);
  rr(x - 420, y - 620, 840, 620, 6); fo('#EBD9B4', 6, '#3B2E22');
  ctx.beginPath(); ctx.moveTo(x - 500, y - 600); ctx.lineTo(x, y - 820); ctx.lineTo(x + 500, y - 600); ctx.closePath(); fo('#B4573A', 6, '#3B2E22');
  for (let k = 0; k < 9; k++) line([[x - 470 + k * 118, y - 610], [x, y - 810]], 'rgba(0,0,0,0.12)', 4);
  board('பால் SOCIETY', x, y - 524, 64, '#1F5E9E', '#fff', 110, '#14304A');
  rr(x - 330, y - 420, 300, 420, 6); fo('#6B4A32', 6, '#3B2E22');
  rr(x + 20, y - 420, 320, 190, 6); fo('#40505E', 6, '#3B2E22');
  // table with the weigh bowl + tester
  rr(x + 30, y - 300, 340, 26, 6); fo('#8A5A3A', 5); line([[x + 60, y - 274], [x + 60, y]], '#5E3D27', 14); line([[x + 340, y - 274], [x + 340, y]], '#5E3D27', 14);
  ctx.beginPath(); ctx.moveTo(x + 70, y - 300); ctx.lineTo(x + 90, y - 380); ctx.lineTo(x + 230, y - 380); ctx.lineTo(x + 250, y - 300); ctx.closePath(); fo(F.metal(x + 70, 0, x + 250, 0, 'alu'), 5);
  rr(x + 265, y - 390, 90, 90, 10); fo('#2A2E37', 5); rr(x + 278, y - 378, 64, 36, 4); fo('#9BE15D', 0);
}
/** horizontal bulk milk cooler. cold 0..1 frost, temp shown */
function chiller(x, y, t, cold, temp) {
  F.shadow(x, y + 4, 760, 0.35);
  for (const dx of [-240, 240]) { rr(x + dx - 18, y - 160, 36, 160, 6); fo(F.metal(x + dx - 18, 0, x + dx + 18, 0, 'steel'), 4); }
  rr(x - 340, y - 470, 680, 320, 150); fo(F.metal(0, y - 470, 0, y - 150, 'alu', true), 6);
  ell(x, y - 430, 240, 14, 'rgba(255,255,255,0.55)');
  for (const dx of [-170, 0, 170]) line([[x + dx, y - 466], [x + dx, y - 154]], 'rgba(0,0,0,0.12)', 4);
  rr(x - 60, y - 510, 120, 44, 10); fo(F.metal(x - 60, 0, x + 60, 0, 'steel'), 4);
  if (cold > 0) { ctx.save(); rr(x - 340, y - 470, 680, 320, 150); ctx.clip(); ctx.globalAlpha = cold;
    const g = ctx.createLinearGradient(0, y - 470, 0, y - 150); g.addColorStop(0, 'rgba(225,245,255,0.85)'); g.addColorStop(1, 'rgba(170,215,245,0.35)'); ctx.fillStyle = g; ctx.fillRect(x - 340, y - 470, 680, 320);
    for (let k = 0; k < 40; k++) { const fx = x - 330 + rnd(k) * 660, fy = y - 460 + rnd(k + 9) * 300; line([[fx - 10, fy], [fx + 10, fy]], 'rgba(255,255,255,0.9)', 3); line([[fx, fy - 10], [fx, fy + 10]], 'rgba(255,255,255,0.9)', 3); }
    ctx.restore();
    for (let k = 0; k < 6; k++) { const ph = (t * 0.5 + k / 6) % 1; ctx.save(); ctx.globalAlpha = cold * 0.5 * Math.sin(PI * ph); ell(x - 300 + k * 120, y - 140 + 60 * ph, 60 + 40 * ph, 22, 'rgba(235,248,255,0.9)'); ctx.restore(); } }
  // control box
  rr(x + 220, y - 640, 170, 160, 14); fo('#2A2E37', 5); rr(x + 240, y - 620, 130, 70, 8); fo('#0B1A12', 0);
  ctx.font = font(46, 900); ctx.fillStyle = temp <= 4.5 ? '#7FE3FF' : '#FFB547'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${Math.round(temp)}°C`, x + 305, y - 584);
  line([[x + 305, y - 480], [x + 305, y - 465]], C.ink, 10);
}
function tanker(x, y, t, wa) {
  F.shadow(x, y + 4, 980, 0.45);
  const wheel = (wx) => { ctx.save(); ctx.translate(wx, y - 70); ctx.rotate(wa); circle(0, 0, 70, '#22252B', C.ink, 6); circle(0, 0, 36, F.metal(-36, 0, 36, 0, 'steel'), C.ink, 4); for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); circle(0, 22, 6, '#555'); } ctx.restore(); };
  rr(x - 470, y - 150, 760, 40, 6); fo('#2A2E37', 5);
  rr(x - 460, y - 470, 720, 320, 150); fo(F.metal(0, y - 470, 0, y - 150, 'alu', true), 6);
  ell(x - 100, y - 430, 260, 14, 'rgba(255,255,255,0.6)');
  rr(x - 300, y - 380, 400, 110, 14); fo('#1F5E9E', 4, '#14304A'); ctx.font = font(76, 900); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('பால்', x - 100, y - 322);
  // cab
  ctx.beginPath(); ctx.moveTo(x + 300, y - 110); ctx.lineTo(x + 300, y - 440); ctx.lineTo(x + 430, y - 440); ctx.lineTo(x + 500, y - 300); ctx.lineTo(x + 500, y - 110); ctx.closePath(); fo('#E9A23B', 6);
  ctx.beginPath(); ctx.moveTo(x + 330, y - 410); ctx.lineTo(x + 420, y - 410); ctx.lineTo(x + 470, y - 310); ctx.lineTo(x + 330, y - 310); ctx.closePath(); fo('#8FC3E0', 5);
  circle(x + 495, y - 170, 18, '#FFF1B8', C.ink, 4);
  wheel(x - 330); wheel(x - 170); wheel(x + 400);
}
/** cream separator: cutaway bowl. sp 0..1 spinning, cr 0..1 cream out, sk skim out */
function separator(x, y, t, sp, cr, sk, ang) {
  F.shadow(x, y + 4, 560, 0.4);
  ctx.beginPath(); ctx.moveTo(x - 170, y); ctx.lineTo(x - 120, y - 330); ctx.lineTo(x + 120, y - 330); ctx.lineTo(x + 170, y); ctx.closePath(); fo(F.metal(x - 170, 0, x + 170, 0, 'steel'), 6);
  rr(x - 60, y - 250, 120, 120, 14); fo('#2A2E37', 4); circle(x, y - 190, 26, sp > 0.1 ? '#3DBE6A' : '#555', C.ink, 4);
  // bowl
  const by = y - 560, R = 230;
  ctx.beginPath(); ctx.moveTo(x - R, by - 120); ctx.quadraticCurveTo(x - R - 30, by + 160, x, by + 230); ctx.quadraticCurveTo(x + R + 30, by + 160, x + R, by - 120); ctx.closePath(); fo(F.metal(x - R, 0, x + R, 0, 'steel'), 7);
  ctx.save(); ctx.beginPath(); ctx.moveTo(x - R + 30, by - 110); ctx.quadraticCurveTo(x - R + 10, by + 140, x, by + 195); ctx.quadraticCurveTo(x + R - 10, by + 140, x + R - 30, by - 110); ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#F6F4EC'; ctx.fillRect(x - R, by - 130, 2 * R, 360);
  // spinning: stripes sliding sideways like a rotating drum
  for (let k = 0; k < 14; k++) { const u = ((k / 14 + ang / TAU) % 1 + 1) % 1, sx = x + (R - 20) * Math.cos(PI * (1 - u)); line([[sx, by - 120], [sx, by + 200]], `rgba(150,160,175,${0.25 + 0.35 * Math.sin(PI * u)})`, 8); }
  // cream gathers in the middle core
  if (cr > 0) { const g = ctx.createRadialGradient(x, by + 30, 10, x, by + 30, 120 * cr + 10); g.addColorStop(0, 'rgba(255,214,110,0.95)'); g.addColorStop(1, 'rgba(255,214,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, by - 130, 2 * R, 360); }
  ctx.restore();
  F.hatch(x - R - 6, by - 150, 2 * R + 12, 34, { fill: '#9AA3B2', line: 'rgba(0,0,0,0.35)', step: 14 });
  rr(x - 40, by - 300, 80, 160, 12); fo(F.metal(x - 40, 0, x + 40, 0, 'dark'), 5);
  // pipes: cream out the top right, skim out the left
  const pipe = (pts, col, flow, on) => { line(pts, C.ink, 46); line(pts, F.metal(0, 0, 40, 40, 'steel'), 32); if (on > 0) { ctx.save(); ctx.setLineDash([26, 30]); ctx.lineDashOffset = -flow; ctx.lineCap = 'round'; ctx.globalAlpha = on; ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.strokeStyle = col; ctx.lineWidth = 18; ctx.stroke(); ctx.restore(); } };
  pipe([[x + 20, by - 280], [x + 20, by - 360], [x + 380, by - 360], [x + 380, by - 100]], '#FFD66E', t * 260, cr);
  pipe([[x - R + 10, by + 60], [x - 380, by + 60], [x - 380, y - 40]], '#E6F2FF', t * 260, sk);
  if (sp > 0.5) K.speedLines(x, by + 40, 1, 0.6, { n: 4, len: 120, gap: 70, color: 'rgba(255,255,255,0.7)' });
}
/** standardising tank: level, sight-glass window at (x, y-300) */
function stdTank(x, y, t, lvl) {
  F.shadow(x, y + 4, 480, 0.35);
  for (const dx of [-140, 140]) { rr(x + dx - 16, y - 120, 32, 120, 6); fo(F.metal(0, 0, 30, 0, 'steel'), 4); }
  rr(x - 190, y - 640, 380, 520, 60); fo(F.metal(x - 190, 0, x + 190, 0, 'alu'), 6);
  ell(x, y - 640, 190, 34, F.metal(x - 190, 0, x + 190, 0, 'steel'), 0, C.ink, 5);
  ell(x - 110, y - 400, 14, 160, 'rgba(255,255,255,0.4)');
  // inlet funnel on the left (waist height)
  line([[x - 190, y - 360], [x - 300, y - 360], [x - 300, y - 300]], C.ink, 34); line([[x - 190, y - 360], [x - 300, y - 360], [x - 300, y - 300]], F.metal(0, 0, 30, 30, 'steel'), 22);
  ctx.beginPath(); ctx.moveTo(x - 360, y - 380); ctx.lineTo(x - 240, y - 380); ctx.lineTo(x - 285, y - 320); ctx.lineTo(x - 315, y - 320); ctx.closePath(); fo(F.metal(x - 360, 0, x - 240, 0, 'steel'), 5);
  // level gauge
  rr(x + 120, y - 600, 40, 420, 18); fo('#1A2430', 4); const lh = 400 * lvl; rr(x + 126, y - 190 - lh, 28, lh, 12); fo(lvl > 0.62 ? '#FFD66E' : '#F2F4F7', 0);
  // sight glass
  circle(x - 10, y - 300, 86, '#26303B', C.ink, 6); circle(x - 10, y - 300, 72, '#F4F2EA'); circle(x - 10, y - 300, 86, null, F.metal(x - 96, 0, x + 76, 0, 'steel'), 10);
}
function germ(x, y, r, t, seed, a = 1, sc = 1) {
  if (a <= 0.01 || sc <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x + 10 * Math.sin(t * 3 + seed), y + 8 * Math.cos(t * 2.5 + seed)); ctx.scale(sc, sc); ctx.rotate(0.2 * Math.sin(t * 4 + seed));
  ctx.beginPath(); for (let k = 0; k < 20; k++) { const an = k / 20 * TAU, rr2 = r * (k % 2 ? 1 : 1.22); ctx.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); } ctx.closePath(); fo(seed % 2 ? '#7BC74D' : '#A46BE0', 5);
  circle(-r * 0.32, -r * 0.15, r * 0.26, '#fff', C.ink, 3); circle(r * 0.32, -r * 0.15, r * 0.26, '#fff', C.ink, 3); circle(-r * 0.28, -r * 0.1, r * 0.11, C.ink); circle(r * 0.36, -r * 0.1, r * 0.11, C.ink);
  ctx.beginPath(); ctx.arc(0, r * 0.25, r * 0.3, 0.15 * PI, 0.85 * PI); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}
/** plate pasteurizer. heat 0..1 (left half glows), cool 0..1 (right half frosts blue), hot pipe at (x-400, y-300) */
function pasteurizer(x, y, t, heat, cool, temp) {
  F.shadow(x, y + 4, 820, 0.4);
  rr(x - 340, y - 680, 680, 40, 8); fo(F.metal(0, y - 680, 0, y - 640, 'dark', true), 5); rr(x - 340, y - 80, 680, 40, 8); fo(F.metal(0, y - 80, 0, y - 40, 'dark', true), 5);
  for (const dx of [-330, 300]) { rr(x + dx, y - 680, 30, 680, 6); fo(F.metal(0, 0, 30, 0, 'dark'), 4); }
  for (let k = 0; k < 22; k++) { const px = x - 290 + k * 27, hot = k < 11; rr(px, y - 630, 20, 540, 6);
    const c = hot ? `rgb(${Math.round(lerp(200, 255, heat))},${Math.round(lerp(205, 140, heat))},${Math.round(lerp(212, 70, heat))})` : `rgb(${Math.round(lerp(200, 150, cool))},${Math.round(lerp(205, 210, cool))},${Math.round(lerp(212, 255, cool))})`;
    fo(c, 3); }
  if (heat > 0.05) F.addGlow(x - 150, y - 360, 360, '255,140,60', 0.55 * heat);
  if (cool > 0.05) F.addGlow(x + 150, y - 360, 300, '120,200,255', 0.45 * cool);
  // the hot inlet pipe the host touches (waist height), outlet on the right
  const hp = [[x - 340, y - 300], [x - 520, y - 300]]; line(hp, C.ink, 46); line(hp, heat > 0.3 ? `rgb(255,${Math.round(lerp(190, 110, heat))},80)` : F.metal(0, 0, 30, 30, 'steel'), 32); if (heat > 0.3) F.addGlow(x - 430, y - 300, 120, '255,120,50', 0.6 * heat);
  const op = [[x + 340, y - 300], [x + 520, y - 300], [x + 520, y - 700]]; line(op, C.ink, 46); line(op, cool > 0.3 ? '#BFE6FF' : F.metal(0, 0, 30, 30, 'steel'), 32);
  // dial on top
  circle(x, y - 760, 80, '#F7F4EE', C.ink, 7); const an = PI * (0.75 + 1.5 * clamp(temp / 90)); line([[x, y - 760], [x + Math.cos(an) * 60, y - 760 + Math.sin(an) * 60]], '#E5484D', 7); circle(x, y - 760, 10, C.ink);
  ctx.font = font(34, 900); ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${Math.round(temp)}°C`, x, y - 715);
  line([[x, y - 680], [x, y - 690]], C.ink, 12);
}
/** printed film strip (vertical): the same print as the finished packet (blue band + பால் + thin lower band), period = one packet */
const PP = 129;
function filmStrip(x0, y0, w, y1, off) {
  if (y1 <= y0 + 1) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, y1 - y0); ctx.clip();
  const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#E6ECF3'); g.addColorStop(0.5, '#FFFFFF'); g.addColorStop(1, '#D3DBE5'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, y1 - y0);
  ctx.font = font(24, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let py = y0 - PP + (((off % PP) + PP) % PP); py < y1; py += PP) {
    ctx.fillStyle = '#2F6FD6'; ctx.fillRect(x0, py + 13, w, 49); ctx.fillRect(x0, py + 101, w, 15);
    ctx.fillStyle = '#fff'; ctx.fillText('பால்', x0 + w / 2, py + 38); line([[x0, py], [x0 + w, py]], 'rgba(0,0,0,0.15)', 2);
  }
  ell(x0 + w * 0.25, (y0 + y1) / 2, 6, (y1 - y0) * 0.4, 'rgba(255,255,255,0.5)');
  ctx.restore(); rr(x0, y0, w, y1 - y0, 3); fo(null, 4);
}
/** vertical form-fill-seal machine. o: { roll angle, off print feed, tube 0..1 formed, hang 0..1 pouch below the jaws, puff 0..1 filled,
 *  flow (milk stream), jaw 0..1 closed, seal glow, knife 0..1 blade across, cut flash } */
function packMachine(x, y, t, o) {
  F.shadow(x, y + 4, 640, 0.4);
  rr(x - 260, y - 1180, 40, 1180, 6); fo(F.metal(0, 0, 40, 0, 'dark'), 5); rr(x + 220, y - 1180, 40, 1180, 6); fo(F.metal(0, 0, 40, 0, 'dark'), 5);
  rr(x - 280, y - 1200, 560, 40, 8); fo(F.metal(0, y - 1200, 0, y - 1160, 'steel', true), 5);
  // film roll at the top: printed film wound on, blue print showing in the layers
  const rx = x - 40, ry = y - 1060; ctx.save(); ctx.translate(rx, ry); ctx.rotate(o.roll);
  circle(0, 0, 110, '#F4F7FA', C.ink, 6); for (let k = 0; k < 7; k++) circle(0, 0, 100 - k * 11, null, k % 2 ? 'rgba(47,111,214,0.85)' : 'rgba(255,255,255,0.9)', 5);
  circle(0, 0, 26, F.metal(-26, 0, 26, 0, 'steel'), C.ink, 4); line([[0, -26], [0, -100]], 'rgba(47,111,214,0.9)', 8);
  ctx.restore();
  // film from the roll down to the forming collar, its print running with the feed
  { ctx.beginPath(); ctx.moveTo(rx + 108, ry + 20); ctx.quadraticCurveTo(x + 110, y - 900, x + 60, y - 820); ctx.strokeStyle = C.ink; ctx.lineWidth = 28; ctx.stroke(); ctx.strokeStyle = '#F7FAFC'; ctx.lineWidth = 20; ctx.stroke();
    ctx.save(); ctx.setLineDash([49, 80]); ctx.lineDashOffset = -o.off; ctx.strokeStyle = '#2F6FD6'; ctx.lineWidth = 20; ctx.stroke(); ctx.restore(); }
  // the film tube (formed round the fill pipe), same print as the packet
  const JY = y - 420, ty0 = y - 760, ty1 = lerp(ty0, JY, o.tube);
  if (o.tube > 0) filmStrip(x - 46, ty0, 92, ty1, o.off);
  // forming collar (cone)
  ctx.beginPath(); ctx.moveTo(x - 130, y - 840); ctx.lineTo(x + 130, y - 840); ctx.lineTo(x + 60, y - 760); ctx.lineTo(x - 60, y - 760); ctx.closePath(); fo(F.metal(x - 130, 0, x + 130, 0, 'steel'), 5);
  // fill pipe (seen through the film)
  ctx.save(); ctx.globalAlpha = 0.85; rr(x - 12, y - 980, 24, 300, 8); fo(F.metal(x - 12, 0, x + 12, 0, 'steel'), 4); ctx.restore();
  // the pouch hanging under the jaws: same art as the finished packet, flat when empty, puffs up as it fills
  if (o.hang > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 200, JY - 10, 400, 400); ctx.clip();
    ctx.translate(x, JY + 70 - PP * (1 - o.hang)); ctx.scale(0.8 + 0.2 * o.puff, 1); pouch(0, 0, 0.7, 0, '#2F6FD6'); ctx.restore(); }
  if (o.flow > 0) { ctx.save(); ctx.globalAlpha = o.flow; rr(x - 6, y - 684, 12, JY + 70 - (y - 684), 6); fo('#FBFBF6', 0); ctx.restore(); }
  // sealing jaws
  const open = 150 * (1 - o.jaw);
  for (const s of [-1, 1]) { rr(s < 0 ? x - 70 - open - 130 : x + 70 + open, JY - 30, 130, 60, 10); fo(o.seal > 0 ? `rgb(255,${Math.round(lerp(200, 120, o.seal))},70)` : F.metal(0, JY - 30, 0, JY + 30, 'steel', true), 5);
    line([[s < 0 ? x - 200 - open : x + 200 + open, JY], [s * 250 + x, JY]], C.ink, 16); }
  if (o.seal > 0) F.addGlow(x, JY, 160, '255,130,50', 0.8 * o.seal);
  // the knife slides through the middle of the seal
  if (o.knife > 0 && o.knife < 1) { const bx = lerp(x - 230, x + 230, o.knife); ctx.beginPath(); ctx.moveTo(bx - 70, JY - 7); ctx.lineTo(bx + 60, JY - 7); ctx.lineTo(bx + 80, JY); ctx.lineTo(bx + 60, JY + 7); ctx.lineTo(bx - 70, JY + 7); ctx.closePath(); fo(F.metal(0, JY - 7, 0, JY + 7, 'steel', true), 3);
    rr(bx - 130, JY - 12, 60, 24, 6); fo('#E5484D', 4); }
  if (o.cut > 0) { line([[x - 80, JY], [x + 80, JY]], `rgba(255,255,255,${o.cut})`, 6); F.addGlow(x, JY, 90, '255,255,255', 0.7 * o.cut); }
  // body panel with a little screen
  rr(x - 220, y - 270, 440, 270, 16); fo(F.metal(x - 220, 0, x + 220, 0, 'alu'), 6); rr(x - 160, y - 230, 160, 90, 8); fo('#0B1A12', 4);
  ctx.font = font(30, 900); ctx.fillStyle = '#9BE15D'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('500 ml', x - 80, y - 185); circle(x + 120, y - 185, 26, '#3DBE6A', C.ink, 4);
}
function conveyor(x0, x1, y, t, run) {
  rr(x0, y - 20, x1 - x0, 40, 20); fo('#2A2E37', 5);
  ctx.save(); ctx.setLineDash([18, 22]); ctx.lineDashOffset = -t * 160 * run; line([[x0 + 20, y - 14], [x1 - 20, y - 14]], '#5A616C', 6); ctx.restore();
  for (let xx = x0 + 60; xx < x1; xx += 240) { line([[xx, y + 20], [xx, G]], '#3A3E48', 14); }
}
function crate(x, y, w = 300, h = 170, col = '#2F7D4F') {
  rr(x - w / 2, y - h, w, h, 10); fo(col, 6); for (let k = 1; k < 5; k++) line([[x - w / 2 + k * w / 5, y - h + 10], [x - w / 2 + k * w / 5, y - 10]], 'rgba(0,0,0,0.25)', 8); line([[x - w / 2 + 10, y - h / 2], [x + w / 2 - 10, y - h / 2]], 'rgba(0,0,0,0.25)', 8);
}
function coldRoom(x, y, t, open) {
  rr(x - 180, y - 900, 380, 900, 10); fo('#DDE6EE', 6); rr(x - 150, y - 820, 320, 820, 6); fo('#2B3A4A', 5);
  ctx.save(); ctx.beginPath(); ctx.rect(x - 150, y - 820, 320, 820); ctx.clip(); const g = ctx.createLinearGradient(x - 150, 0, x + 170, 0); g.addColorStop(0, 'rgba(140,210,255,0.5)'); g.addColorStop(1, 'rgba(140,210,255,0.1)'); ctx.fillStyle = g; ctx.fillRect(x - 150, y - 820, 320, 820);
  for (let k = 0; k < 4; k++) crate(x + 10, y - k * 175, 260, 165, '#2F7D4F'); ctx.restore();
  rr(x - 150 + 320 * open, y - 820, 320 * (1 - open), 820, 6); fo(F.metal(x - 150, 0, x + 170, 0, 'alu'), 5);
  board('COLD ROOM', x + 30, y - 944, 44, '#1F5E9E', '#fff', 74);
  ctx.save(); ctx.globalAlpha = 0.6; for (let k = 0; k < 4; k++) { const ph = (t * 0.4 + k / 4) % 1; ell(x + 180 + 80 * ph, y - 60 - 40 * ph, 60 + 50 * ph, 20, `rgba(225,242,255,${0.6 * (1 - ph)})`); } ctx.restore();
}
function shop(x, y, t) {
  F.shadow(x, y + 4, 1100, 0.3);
  rr(x - 450, y - 1000, 900, 1000, 8); fo('#E7C79A', 6, '#3B2E22'); rr(x - 400, y - 860, 800, 520, 6); fo('#4A3526', 5);
  // shelves inside
  for (let k = 0; k < 3; k++) { line([[x - 390, y - 720 + k * 140], [x + 390, y - 720 + k * 140]], '#2E2018', 12); for (let j = 0; j < 9; j++) { rr(x - 370 + j * 86, y - 790 + k * 140, 56, 66, 6); fo(['#E5484D', '#F5A524', '#3D8BFD', '#3DBE6A', '#8B6CEF'][(j + k) % 5], 3); } }
  // awning
  for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x - 500 + k * 125, y - 1000); ctx.lineTo(x - 375 + k * 125, y - 1000); ctx.lineTo(x - 375 + k * 125, y - 900); ctx.quadraticCurveTo(x - 437 + k * 125, y - 860, x - 500 + k * 125, y - 900); ctx.closePath(); fo(k % 2 ? '#F7F4EE' : '#E5484D', 4); }
  line([[x - 250, y - 1000], [x - 250, y - 1040]], '#3B2E22', 14); line([[x + 250, y - 1000], [x + 250, y - 1040]], '#3B2E22', 14);
  board('அண்ணாச்சி கடை', x, y - 1100, 66, '#F5D33C', C.ink, 130);
  // packets hanging on a string
  line([[x - 380, y - 880], [x + 380, y - 880]], '#555', 4);
  for (let k = 0; k < 9; k++) pouch(x - 340 + k * 85, y - 820 + 3 * Math.sin(t * 2 + k), 0.42, 0.05 * Math.sin(t * 1.5 + k), ['#2F6FD6', '#2FA35A', '#F28C28'][k % 3]);
}
function counter(x, y) { rr(x - 470, y - 360, 940, 360, 8); fo('#8A5A3A', 6, '#3B2E22'); rr(x - 500, y - 380, 1000, 40, 8); fo('#B07A52', 6, '#3B2E22'); for (let k = 0; k < 4; k++) line([[x - 470 + k * 235 + 117, y - 330], [x - 470 + k * 235 + 117, y - 20]], 'rgba(0,0,0,0.18)', 6); }
function puffCloud(x, y, r, a, col = '230,236,240', seed = 0) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},0.95)`); g.addColorStop(0.7, `rgba(${col},0.6)`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  for (let k = 0; k < 6; k++) { const an = rnd(seed + k) * TAU, d = Math.sqrt(rnd(seed + k + 7)) * r * 0.55; circle(x + Math.cos(an) * d, y + Math.sin(an) * d, r * (0.3 + 0.2 * rnd(seed + k + 3)), `rgba(${col},0.6)`); }
  ctx.restore();
}

// ───────────── ground + the dairy building ─────────────
function ground() {
  const [a, b] = viewX(400);
  ctx.fillStyle = '#7E9B57'; ctx.fillRect(a, G, b - a, 4000);
  ctx.fillStyle = '#B9915F'; ctx.fillRect(a, G, b - a, 60);
  // road between the village and the dairy, and to the shop
  for (const [r0, r1] of [[1950, DX0], [DX1, SHOP - 500]]) if (vis(r0, r1)) { ctx.fillStyle = '#4A4D55'; ctx.fillRect(r0, G, r1 - r0, 220); ctx.save(); ctx.setLineDash([80, 70]); line([[r0, G + 110], [r1, G + 110]], '#F5D33C', 10); ctx.restore(); }
  for (let x = 2500; x < DX0 - 400; x += 650) if (vis(x - 60, x + 60)) { F.shadow(x, G + 4, 90, 0.3); rr(x - 34, G - 110, 68, 112, [34, 34, 4, 4]); fo('#F7F4EE', 5); ctx.save(); rr(x - 34, G - 110, 68, 112, [34, 34, 4, 4]); ctx.clip(); ctx.fillStyle = '#F5D33C'; ctx.fillRect(x - 40, G - 120, 80, 42); ctx.restore(); ctx.font = font(24, 900); ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`${Math.round((DX0 - x) / 300)} km`, x, G - 40); }
  if (vis(DX0, DX1)) { ctx.fillStyle = '#C9D2D8'; ctx.fillRect(DX0, G, DX1 - DX0, 4000); for (let x = DX0; x < DX1; x += 160) line([[x, G], [x - 60, G + 260]], 'rgba(0,0,0,0.08)', 4); }
  // grass tufts outside
  for (let k = Math.floor(a / 120); k < b / 120; k++) { const x = k * 120 + rnd(k) * 60; if (x > 1950 && x < DX1 + 50) continue; if (x > DX1 && x < SHOP - 500) continue; const y = G + 30 + rnd(k + 4) * 200;
    for (let j = -1; j <= 1; j++) line([[x, y], [x + j * 14, y - 30 - rnd(k + j) * 20]], '#5E7F3F', 5); }
}
function dairyBack() {
  if (!vis(DX0 - 200, DX1 + 200)) return;
  const top = 120;
  rr(DX0, top, DX1 - DX0, G - top, 0); { const g = ctx.createLinearGradient(0, top, 0, G); g.addColorStop(0, '#DCE6EA'); g.addColorStop(1, '#C3D1D8'); ctx.fillStyle = g; ctx.fill(); }
  // tiles on the lower wall
  ctx.fillStyle = '#E9F0F2'; ctx.fillRect(DX0, G - 520, DX1 - DX0, 520); ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = DX0; x < DX1; x += 80) { ctx.moveTo(x, G - 520); ctx.lineTo(x, G); } for (let y = G - 520; y < G; y += 80) { ctx.moveTo(DX0, y); ctx.lineTo(DX1, y); } ctx.stroke();
  // overhead pipes along the wall
  for (const [y, col] of [[260, '#AEB6C2'], [330, '#8FB7D8']]) { line([[DX0, y], [DX1, y]], C.ink, 40); line([[DX0, y], [DX1, y]], col, 28); }
  // windows with morning light
  for (let x = DX0 + 300; x < DX1 - 200; x += 900) { rr(x, 420, 260, 200, 8); fo('#BFE0F2', 6, '#58646E'); line([[x + 130, 420], [x + 130, 620]], '#58646E', 6); F.keyLight(x + 130, 900, 420, 0.12); }
  ctx.drawImage(POSTER, DX0 + 780, 390, 380, 217);
  // the outer walls + roof
  rr(DX0 - 60, 60, DX1 - DX0 + 120, 80, 8); fo('#8C99A3', 6, '#3B4650');
  rr(DX0 - 60, 140, 60, G - 140, 0); fo('#E0D2B4', 6, '#3B2E22'); rr(DX1, 140, 60, G - 140, 0); fo('#E0D2B4', 6, '#3B2E22');
  board('பால் DAIRY', DX0 + 1850, 16, 84, '#1F5E9E', '#fff', 120, '#14304A');
  // pipes linking the machines (floor level)
  const lk = (pts) => { line(pts, C.ink, 30); line(pts, '#B7C0CC', 18); };
  lk([[SEP + 400, G - 660], [SEP + 400, G - 760], [STD - 60, G - 760], [STD - 60, G - 640]]); lk([[STD + 190, G - 200], [PAST - 520, G - 200], [PAST - 520, G - 300]]); lk([[PAST + 520, G - 700], [PAST + 520, G - 1250], [PACK - 14, G - 1250], [PACK - 14, G - 980]]);
}

export function buildShots(script) {
  buildPoster();
  const CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const w = (n, i) => Wn(n, i);

  // ── key moments ──
  const STINK = w(6, 1);
  const POUR3 = w(4, 3), COLD4 = w(1, 4), BRR = w(3, 4);
  const DRIVE = w(1, 5) + 0.1, ARRIVE = L(6) + 0.45;   // the drive runs into line 6 (longer road)
  const SPIN = w(4, 6), CREAM = w(7, 6);
  const JUG = w(3, 7);
  const GERMS = w(3, 8);
  const HEAT = w(1, 9), TIMER = w(4, 9), OUCH = w(6, 9);
  const KILL = L(10) + 0.15, CHILL10 = w(4, 10);
  const FILM = w(1, 11), TUBE = w(4, 11);
  const FILL = L(12) + 0.1, SEAL = w(3, 12), CUT = w(4, 12) + 0.25;
  const TAK = [w(0, 13), w(1, 13), w(2, 13)], RAIN = w(3, 13);
  const SHOPT = w(1, 14) - 0.35;
  const PK = [w(0, 16), w(4, 16), w(6, 16)];
  const PAY = w(2, 17);

  // ── tanker x ──
  const tankX = (t) => (t < DRIVE ? TK0 : lerp(TK0, DX0 - 520, eio(seg(t, DRIVE, ARRIVE))));
  const tankWA = (t) => (tankX(t) - TK0) / 70;

  // ── camera ──
  const at = (x, y, z) => () => ({ x, y, z });
  // [time, target, move seconds, whip?]: whip = false for the iris and the map transitions (no speed streaks)
  const CK = [
    [0, at(HOOK.x, HOOK.y, HOOK.z)],
    [L(1) - 0.05, at(60, 820, 0.8), 0.01, false],                       // iris from the cow's nose (cut underneath)
    [L(2) - 0.05, at(60, -900, 0.8), 0.55, false],                      // camera rises: the map swings in
    [L(3) - 0.1, at(620, 790, 0.66), 0.5, false], [POUR3 - 0.5, at(1080, 820, 0.8), 0.9],   // dive back down into the village
    [L(4) - 0.05, at(1560, 800, 0.84), 0.6],
    [L(5) - 0.05, at(2300, 780, 0.58), 0.6], [DRIVE, (t) => ({ x: tankX(t) + 150, y: 780, z: 0.58 }), 0.4, false],
    [ARRIVE, at(SEP - 40, 790, 0.84), 0.55],
    [L(7) - 0.05, at(STD - 220, 820, 0.86), 0.6],
    [L(8) - 0.05, at(STD - 10, 1140, 1.9), 0.6],
    [L(9) - 0.05, at(PAST - 200, 820, 0.8), 0.6],
    [L(10) - 0.05, at(PAST + 60, 900, 0.95), 0.6],
    [L(11) - 0.05, at(PACK - 20, 780, 0.7), 0.6], [TUBE - 0.3, at(PACK, 820, 0.85), 0.8],
    [L(12) - 0.05, at(PACK + 20, 1040, 1.15), 0.6],
    [L(13) - 0.05, at(PACK + 500, 820, 0.8), 0.5],
    [L(14) - 0.05, at(COLD - 100, 800, 0.75), 0.5], [SHOPT, at(SHOP - 120, 760, 0.72), 0.6],
    [L(15) - 0.05, at(SHOP - 60, 900, 1.0), 0.6],
    [L(16) - 0.05, at(SHOP - 60, 1210, 1.22), 0.6],
    [L(17) - 0.05, at(SHOP - 240, 820, 0.86), 0.6],
    [L(18) + 0.1, at(HOOK.x, HOOK.y, HOOK.z), 0.7]];
  const camAt = (t) => {
    let v = CK[0][1](t);
    for (let i = 1; i < CK.length; i++) { const [a, fn, m] = CK[i]; if (t < a) break; const e = eio(clamp((t - a) / (m ?? 1.0))); const n = fn(t); v = { x: lerp(v.x, n.x, e), y: lerp(v.y, n.y, e), z: v.z * Math.pow(n.z / v.z, e) }; }
    const end = seg(t, L(18) + 0.8, T.dur);            // settle onto the exact first frame for the loop
    const dx = Math.sin(t * 0.37) * 6 * (1 - end), dy = Math.cos(t * 0.29) * 5 * (1 - end);
    return { x: v.x + dx, y: v.y + dy, z: v.z };
  };
  // whip moments (speed streaks over the screen)
  const WHIPS = CK.slice(1).filter((k) => (k[2] ?? 1) <= 0.6 && k[3] !== false).map((k) => k[0]);
  let FORCE_HOOK = false;   // draw the hook's host (the outgoing picture during the iris)

  // ── packets on the belt: one every PER s leaves the jaws, rides the belt, drops into the crate ──
  const perAt = (t) => (t > RAIN - 0.1 && t < Le(13) + 0.4 ? 0.09 : 0.42);
  // emission times table (so the rate can change without jumps)
  const EM = []; { let tt = -3; while (tt < T.dur + 1) { const inLine12 = tt > L(11) - 0.2 && tt < Le(12) + 0.2; if (!inLine12 && !(tt > Le(12) && tt < RAIN - 0.1)) EM.push(tt); tt += perAt(tt); } TAK.forEach((x) => EM.push(x - 0.6)); EM.sort((a, b) => a - b); }
  const BELT_Y = G - 260, JX = PACK, JY = G - 420;
  function packetPos(age, k) {
    // 0..0.35 drop from jaws to belt, then slide to belt end, then fall into crate (or onto the host in line 13)
    if (age < 0.35) { const q = age / 0.35; return { x: JX + 120 * q, y: lerp(JY + 70, BELT_Y - 70, q * q), r: 0.3 * q }; }
    const v = 900, bx = JX + 120 + (age - 0.35) * v;
    if (bx < CONV1) return { x: bx, y: BELT_Y - 70, r: 0 };
    const fa = age - 0.35 - (CONV1 - JX - 120) / v; const land = 0.42;
    const tx = CRATE + (rnd(k) - 0.5) * 140; if (fa < land) { const q = fa / land; return { x: lerp(CONV1, tx, q), y: BELT_Y - 70 + (G - 120 - BELT_Y + 70) * q * q, r: 1.2 * q * (rnd(k + 1) - 0.3) }; }
    return null;
  }
  function packets(t) {
    for (let k = 0; k < EM.length; k++) { const age = t - EM[k]; if (age < 0 || age > 2.2) continue; const p = packetPos(age, k); if (p) pouch(p.x, p.y, 0.7, p.r, '#2F6FD6'); }
  }

  const IR0 = L(1) - 0.05, IR1 = IR0 + 0.55;
  function counter(t, a) {
    const n = 6000000 * eo(seg(t, 0, w(4, 0))), s = Math.round(n).toString().replace(/(\d)(?=(\d\d)+\d$)/g, '$1,');
    ctx.save(); ctx.globalAlpha = a; ctx.translate(540, 420); const sc = t < 0.3 ? 1 : 1 + 0.06 * Math.sin(PI * seg(t % 0.5, 0, 0.5));
    ctx.scale(sc, sc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(140, 900); ctx.lineWidth = 22; ctx.strokeStyle = C.ink; ctx.strokeText(s, 0, 0); ctx.fillStyle = '#FFD23F'; ctx.fillText(s, 0, 0);
    ctx.font = font(56, 900); ctx.lineWidth = 14; ctx.strokeText('PACKETS / தினமும்', 0, 110); ctx.fillStyle = '#fff'; ctx.fillText('PACKETS / தினமும்', 0, 110);
    ctx.restore();
  }
  // ── the map (line 2), screen space ──
  const MV = [250, 560], MS = [470, 800], MD = [770, 1080], MSH = [330, 1440];
  const ROAD = [MV, MS, [610, 900], MD, [770, 1270], [560, 1390], MSH];
  const partial = (pts, k) => { const L0 = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L0.push(l); tot += l; }
    let rem = tot * clamp(k); const out = [pts[0]]; let ang = 0;
    for (let i = 1; i < pts.length; i++) { const l = L0[i - 1]; ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); if (rem >= l) { out.push(pts[i]); rem -= l; } else { const q = rem / l; out.push([lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)]); break; } }
    return { pts: out, ang }; };
  const label = (txt, x, y, size = 40) => { ctx.font = font(size, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = size * 0.28; ctx.strokeStyle = C.ink; ctx.lineJoin = 'round'; ctx.strokeText(txt, x, y); ctx.fillStyle = '#fff'; ctx.fillText(txt, x, y); };
  function mapView(t) {
    const kIn = eio(seg(t, L(2) - 0.05, L(2) + 0.45)), kOut = eio(seg(t, L(3) - 0.1, L(3) + 0.35));
    const a = Math.min(1, kIn * 1.8) * (1 - kOut); if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(540, 960 - 1100 * (1 - kIn)); ctx.scale(1, 0.3 + 0.7 * kIn); ctx.translate(-540, -960);       // swings down from above and lies flat
    if (kOut > 0) { const sc = 1 + 3.5 * kOut; ctx.translate(MV[0], MV[1]); ctx.scale(sc, sc); ctx.translate(-MV[0], -MV[1]); }   // dives into the village
    ctx.fillStyle = '#93BE6C'; ctx.fillRect(-300, -300, W + 600, H + 600);
    for (let i = -1; i < 10; i++) for (let j = -1; j < 18; j++) { const x = i * 120 + 10 * rnd(i * 31 + j), y = j * 120 + 10 * rnd(j * 17 + i); rr(x + 6, y + 6, 108, 108, 6); ctx.fillStyle = ['#A6CC7A', '#86B35E', '#B8D68A', '#7FAE58', '#9AC46E'][Math.floor(rnd(i * 7 + j * 13) * 5)]; ctx.fill();
      if (rnd(i + j * 3) < 0.4) for (let r = 1; r < 5; r++) line([[x + 10, y + 6 + r * 22], [x + 110, y + 6 + r * 22]], 'rgba(60,100,40,0.18)', 3); }
    // river with a bridge
    ctx.beginPath(); ctx.moveTo(-50, 1180); ctx.bezierCurveTo(300, 1060, 520, 1300, 1130, 940); ctx.strokeStyle = C.ink; ctx.lineWidth = 86; ctx.stroke(); ctx.strokeStyle = '#5DA9E9'; ctx.lineWidth = 74; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 10; ctx.setLineDash([40, 50]); ctx.lineDashOffset = -t * 60; ctx.stroke(); ctx.setLineDash([]);
    // palms from above
    for (let k = 0; k < 22; k++) { const x = 60 + rnd(k * 9) * 960, y = 200 + rnd(k * 5 + 1) * 1400; if (Math.hypot(x - MD[0], y - MD[1]) < 220) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(rnd(k) * 3);
      for (let j = 0; j < 6; j++) { ctx.rotate(TAU / 6); ell(0, -26, 12, 28, '#3E7A3A'); } circle(0, 0, 8, '#6B4A32'); ctx.restore(); }
    // road + the route lighting up, a tiny tanker riding it
    line(ROAD, C.ink, 62); line(ROAD, '#6B7079', 48); ctx.save(); ctx.setLineDash([22, 26]); line(ROAD, 'rgba(255,255,255,0.8)', 5); ctx.restore();
    const kr = eio(seg(t, L(2) + 0.15, Le(2) - 0.05)), pr = partial(ROAD, kr);
    if (kr > 0) { line(pr.pts, 'rgba(255,210,63,0.4)', 92); line(pr.pts, '#FFD23F', 24); }
    // places
    for (const [dx, dy] of [[-110, -70], [-30, -120], [60, -80], [-120, 20], [-50, 80]]) { const x = MV[0] + dx, y = MV[1] + dy; rr(x - 32, y - 26, 64, 52, 6); fo('#C8553D', 4); line([[x - 32, y], [x + 32, y]], '#8E3526', 4); }
    { const x = MV[0] + 70, y = MV[1] + 40; ell(x, y, 38, 20, '#F7F4EE', 0, C.ink, 4); ell(x - 10, y - 4, 10, 8, '#2E2724'); ell(x + 14, y + 5, 8, 6, '#2E2724'); circle(x + 44, y, 12, '#F7F4EE', C.ink, 4); }
    rr(MS[0] - 60, MS[1] - 46, 120, 92, 8); fo('#2F6FD6', 5); line([[MS[0] - 60, MS[1]], [MS[0] + 60, MS[1]]], '#1F4E9E', 5);
    rr(MD[0] - 140, MD[1] - 100, 280, 200, 10); fo('#B9C3CC', 6); for (let k = 1; k < 6; k++) line([[MD[0] - 140 + k * 46, MD[1] - 100], [MD[0] - 140 + k * 46, MD[1] + 100]], 'rgba(0,0,0,0.12)', 4);
    circle(MD[0] + 90, MD[1] - 50, 30, '#E3E8EC', C.ink, 4); circle(MD[0] + 90, MD[1] + 20, 30, '#E3E8EC', C.ink, 4);
    rr(MSH[0] - 66, MSH[1] - 50, 132, 100, 8); fo('#F5D33C', 5); for (let k = 0; k < 6; k++) { rr(MSH[0] - 66 + k * 22, MSH[1] + 40, 22, 18, 0); fo(k % 2 ? '#fff' : '#E5484D', 0); }
    label('கிராமம்', MV[0] - 20, MV[1] - 200); label('SOCIETY', MS[0] - 10, MS[1] + 88, 36); label('DAIRY', MD[0], MD[1] + 145); label('கடை', MSH[0] - 150, MSH[1] + 10);
    if (kr > 0.02 && kr < 0.999) { const [x, y] = pr.pts[pr.pts.length - 1]; ctx.save(); ctx.translate(x, y); ctx.rotate(pr.ang); rr(-44, -18, 64, 36, 14); fo('#DDE3E8', 4); rr(20, -16, 28, 32, 6); fo('#E9A23B', 4); ctx.restore(); }
    chip('1 குளிர்', MS[0] + 230, MS[1] - 60, pop(t, w(1, 2) + 0.05), { color: '#7FD3FF', size: 52 });
    chip('2 சூடு', MD[0] - 30, MD[1] - 175, pop(t, w(2, 2)), { color: '#FF9F43', size: 52 });
    chip('3 சீல்', MD[0] + 90, MD[1] + 230, pop(t, w(3, 2)), { color: '#3DBE6A', fg: '#fff', size: 52 });
    ctx.restore();
  }
  // the shopkeeper: white banian, towel over the shoulder, moustache
  function shopkeeper(x, y, t, pose) {
    const h = 640, r = h * 0.135, d = -1;
    K.person({ style: { body: '#FAFAF5', bodyDark: '#E2E2D8', hat: 'hair', badgeOn: false }, x, y, h, t, dir: d, pose, mood: 'happy' });
    const hy = y - h + r - Math.sin(t * 2.2) * h * 0.003, top = hy + r * 0.9, th = h * 0.27, tw = r * 1.32;
    // banian: scoop neck, deep armholes and thin straps, ribbed hem
    ctx.beginPath(); ctx.moveTo(x - tw * 0.26, top + 4); ctx.quadraticCurveTo(x, top + th * 0.38, x + tw * 0.26, top + 4); ctx.strokeStyle = '#B9B9AE'; ctx.lineWidth = 5; ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * tw * 0.36, top + 6); ctx.quadraticCurveTo(x + s * tw * 0.3, top + th * 0.3, x + s * tw * 0.5, top + th * 0.42); ctx.strokeStyle = '#B9B9AE'; ctx.lineWidth = 5; ctx.stroke(); }
    for (let k = 0; k < 9; k++) line([[x - tw * 0.4 + k * tw * 0.1, top + th * 0.62], [x - tw * 0.4 + k * tw * 0.1, top + th * 0.7]], 'rgba(0,0,0,0.12)', 3);
    // thundu (checked towel) over the left shoulder
    ctx.save(); ctx.beginPath(); ctx.moveTo(x + tw * 0.18, top - 2); ctx.lineTo(x + tw * 0.46, top + 4); ctx.lineTo(x + tw * 0.44, top + th * 0.6); ctx.lineTo(x + tw * 0.2, top + th * 0.62); ctx.closePath(); fo('#E8E2D0', 4); ctx.clip();
    for (let k = -4; k < 8; k++) { line([[x + tw * 0.1, top + k * 22], [x + tw * 0.6, top + k * 22]], 'rgba(229,72,77,0.75)', 6); line([[x + tw * 0.14 + k * 20, top - 10], [x + tw * 0.14 + k * 20, top + th]], 'rgba(229,72,77,0.5)', 4); }
    ctx.restore();
    // moustache
    const fx = x + d * r * 0.16, fy = hy + r * 0.1 + r * 0.22;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + s * r * 0.18, fy - r * 0.07, fx + s * r * 0.3, fy + r * 0.04); ctx.quadraticCurveTo(fx + s * r * 0.16, fy + r * 0.03, fx, fy + r * 0.05); ctx.closePath(); fo(C.ink, 0); }
  }

  // ── the cover (capture.mjs thumb --cover): cow → three arrows → the three coloured packets, on a sunburst ──
  function coverScene() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1A6FD8'); g.addColorStop(0.45, '#46B8F0'); g.addColorStop(1, '#BDEBFF'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    ctx.save(); ctx.translate(540, 1080); for (let k = 0; k < 28; k++) { ctx.rotate(TAU / 28); if (k % 2) continue; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-170, -1500); ctx.lineTo(170, -1500); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fill(); } ctx.restore();
    F.addGlow(540, 950, 650, '255,245,200', 0.55);
    // green hill the cow stands on
    ctx.beginPath(); ctx.moveTo(-50, 1080); ctx.quadraticCurveTo(540, 900, 1130, 1080); ctx.lineTo(1130, 1130); ctx.quadraticCurveTo(540, 1000, -50, 1130); ctx.closePath(); fo('#6DBE4B', 8);
    ctx.save(); ctx.translate(470, 1000); ctx.scale(0.8, 0.8); cow(0, 0, 0.3); ctx.restore();
    // arrows from the cow out to each packet
    const cols = ['#F28C28', '#2FA35A', '#2F6FD6'], px = [200, 540, 880], py = 1480, fats = ['6%', '4.5%', '3%'];
    for (let i = 0; i < 3; i++) {
      const x0 = 500 + (i - 1) * 50, y0 = 1060, x1 = px[i], y1 = py - 205, cx = lerp(x0, x1, 0.75), cy = lerp(y0, y1, 0.2);
      const ang = Math.atan2(y1 - cy, x1 - cx);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1 - Math.cos(ang) * 40, y1 - Math.sin(ang) * 40); ctx.lineCap = 'round';
      ctx.strokeStyle = C.ink; ctx.lineWidth = 46; ctx.stroke(); ctx.strokeStyle = cols[i]; ctx.lineWidth = 30; ctx.stroke();
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-52, -46); ctx.lineTo(-52, 46); ctx.closePath(); fo(cols[i], 8); ctx.restore();
    }
    for (let i = 0; i < 3; i++) {
      F.addGlow(px[i], py, 260, i === 0 ? '255,170,80' : i === 1 ? '120,230,140' : '120,180,255', 0.6);
      F.shadow(px[i], py + 175, 220, 0.35);
      pouch(px[i], py, 1.45, (i - 1) * 0.08, cols[i]);
      chip(fats[i], px[i], py + 50, 1, { color: '#FFFFFF', fg: cols[i], size: 58 });
    }
    // sparkles
    for (let k = 0; k < 12; k++) { const x = 80 + rnd(k * 3) * 920, y = 560 + rnd(k * 7) * 520, r = 14 + rnd(k) * 18; if (Math.abs(x - 500) < 330 && y > 560) continue; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill(); }
  }

  const shot = {
    id: 'WORLD', at: 0, note: 'village → chiller → tanker → separator → standardise → germs → pasteurise → film → seal → packet rain → shop → colours → loop',
    noFade: true,
    camAt, bg: background,
    draw(lt, d, t) {
      if (window.OP?.coverMode) return;
      K.shake(t, OUCH, 0.25, 8); K.shake(t, RAIN, 0.4, 6);
      dairyBack();
      ground();
      // village
      if (vis(COW - 400, COW + 600)) cow(COW, G, t);
      if (vis(SOC - 520, SOC + 520)) society(SOC, G);
      // farmer beside the cow with his can
      if (t > L(2) && vis(COW + 200, COW + 700)) { F.shadow(COW + 520, G + 4, 260, 0.35); can(COW + 640, G, 0.9); K.person({ who: 'pal', x: COW + 520, y: G, h: 640, t, dir: -1, pose: 'idle', mood: 'happy' }); }
      // the can left in the sun (line 1)
      if (vis(-360, -160)) { rr(-340, G - 170, 160, 170, 8); fo('#8A5A3A', 5); can(-260, G - 170, 0.85); }
      const temp4 = t < COLD4 ? 30 : lerp(30, 4, seg(t, COLD4, COLD4 + 1.0));
      if (vis(CHL - 400, CHL + 420)) chiller(CHL, G, t, seg(t, COLD4, COLD4 + 1.0), temp4);
      // hose from the chiller into the tanker while it fills
      if (t > L(5) - 0.4 && t < DRIVE) { const k = seg(t, L(5) - 0.4, L(5)); line([[CHL + 340, G - 250], [CHL + 480, G - 120], [TK0 - 300, G - 470]], C.ink, 26 * k); line([[CHL + 340, G - 250], [CHL + 480, G - 120], [TK0 - 300, G - 470]], '#3B6EA8', 16 * k); }
      if (vis(tankX(t) - 600, tankX(t) + 600)) tanker(tankX(t), G, t, tankWA(t));
      if (t > DRIVE && t < ARRIVE) { const x = tankX(t); K.speedLines(x - 520, G - 300, -1, 0.8, { n: 5, len: 200, gap: 60, color: 'rgba(255,255,255,0.8)' }); for (let k = 0; k < 4; k++) { const ph = (t * 2 + k / 4) % 1; puffCloud(x - 470 - 200 * ph, G - 60, 30 + 50 * ph, 0.5 * (1 - ph), '200,190,175', k); } }

      // dairy machines
      const sp = seg(t, SPIN - 0.6, SPIN + 0.3), ang = t < SPIN - 0.6 ? 0 : (t - (SPIN - 0.6)) * 14;
      if (vis(SEP - 450, SEP + 450)) separator(SEP, G, t, sp, seg(t, CREAM - 0.2, CREAM + 0.8), seg(t, CREAM, CREAM + 0.8), ang);
      const lvl = lerp(0.48, 0.72, seg(t, JUG + 0.2, Le(7)));
      if (vis(STD - 400, STD + 250)) stdTank(STD, G, t, lvl);
      const heat = seg(t, HEAT, HEAT + 0.6), cool = seg(t, CHILL10, CHILL10 + 0.6);
      const temp9 = t < HEAT ? 4 : t < CHILL10 ? lerp(4, 72, seg(t, HEAT, HEAT + 0.8)) : lerp(72, 4, seg(t, CHILL10, CHILL10 + 0.7));
      if (vis(PAST - 550, PAST + 560)) pasteurizer(PAST, G, t, heat, cool, temp9);

      // packing machine state
      let mo;
      if (t > L(11) - 0.2 && t < CUT + 0.5) {
        const fed = (Math.min(t, TUBE + 0.5) - FILM) * 260;
        mo = { roll: t > FILM ? (Math.min(t, TUBE + 0.5) - FILM) * 2 : 0, off: t > FILM ? fed : 0, tube: t < TUBE - 0.3 ? 0.15 : seg(t, TUBE - 0.3, TUBE + 0.5),
          hang: t < CUT + 0.05 ? seg(t, TUBE + 0.5, TUBE + 0.85) : 0, puff: seg(t, FILL, FILL + 0.9), flow: t > FILL && t < SEAL - 0.1 ? 1 : 0, jaw: eo(seg(t, SEAL - 0.25, SEAL)),
          seal: t > SEAL && t < CUT ? 1 - 0.4 * seg(t, SEAL, CUT) : 0, knife: seg(t, CUT - 0.2, CUT + 0.05), cut: t > CUT && t < CUT + 0.35 ? 1 - seg(t, CUT, CUT + 0.35) : 0 };
      } else {
        // running: one cycle between two packet drops (EM): feed, fill, close, seal, knife, drop
        let i = 0; while (i < EM.length - 1 && EM[i + 1] <= t) i++;
        const e0 = EM[i], e1 = EM[i + 1] ?? e0 + 0.42, ph = clamp((t - e0) / Math.max(0.05, e1 - e0));
        mo = { roll: t * 2, off: (i + eio(seg(ph, 0, 0.3))) * PP, tube: 1, hang: 1, puff: seg(ph, 0.05, 0.55), flow: ph > 0.05 && ph < 0.55 ? 1 : 0, jaw: eo(seg(ph, 0.55, 0.68)),
          seal: ph > 0.68 && ph < 0.9 ? 0.8 : 0, knife: seg(ph, 0.86, 1), cut: ph > 0.9 ? 1 - 0.5 * seg(ph, 0.9, 1) : 0 };
      }
      const beltRun = t > L(11) - 0.2 && t < Le(12) + 0.2 ? 0 : 1;
      if (vis(PACK - 300, CRATE + 300)) { conveyor(PACK - 40, CONV1 + 20, BELT_Y, t, beltRun); packMachine(PACK, G, t, mo); F.shadow(CRATE, G + 4, 360, 0.35); crate(CRATE, G); }
      if (vis(COLD - 250, COLD + 300)) coldRoom(COLD, G, t, t > L(14) - 0.2 ? seg(t, L(14), L(14) + 0.4) * (1 - seg(t, SHOPT - 0.2, SHOPT + 0.2)) : 0);
      // the sealed packet out of the jaws (line 12)
      if (t > CUT + 0.05 && t < L(13)) { const q = seg(t, CUT + 0.05, CUT + 0.45); pouch(JX + 40 * q, lerp(JY + 70, BELT_Y - 70, q * q), 0.7, 0.2 * q, '#2F6FD6'); }

      // the host (draws juggled / held packets)
      drawHost(t);
      packets(t);
      // line 13: the pile burying him
      if (t > RAIN) { const k = seg(t, RAIN, Le(13) + 0.1), hgt = 620 * eo(k), ux = CRATE - 40;
        const n = Math.floor(70 * k); for (let j = 0; j < n; j++) { const u = rnd(j * 3 + 1), v = Math.sqrt(rnd(j * 5 + 2)); const px = ux + (u - 0.5) * 420 * (1 - 0.6 * v), py = G - 60 - v * hgt * (1 - Math.abs(u - 0.5)); pouch(px, py, 0.62, (rnd(j) - 0.5) * 2, '#2F6FD6', t < L(14) + 0.4 ? 1 : 0); } }

      // shop
      if (vis(SHOP - 900, SHOP + 700)) {
        const sunK = seg(t, SHOPT - 0.3, L(16));
        F.addGlow(SHOP + 380, G - 400 - 500 * sunK, 700, '255,200,120', 0.55 * sunK + 0.15);
        shop(SHOP, G, t);
        shopkeeper(SHOP + 330, G - 40, t, t > PAY ? 'thumbs' : 'idle');
        counter(SHOP - 60, G);
        // the three colours on the counter
        const cy = G - 380, cols = ['#F28C28', '#2FA35A', '#2F6FD6'], fats = ['6%', '4.5%', '3%'], pr = ['₹₹₹', '₹₹', '₹'];
        for (let i = 0; i < 3; i++) { const px = SHOP - 360 + i * 230, up = t > PK[i] ? eob(seg(t, PK[i], PK[i] + 0.35)) : 0, bob = 2 * Math.sin(t * 2 + i);
          F.shadow(px, cy + 4, 170, 0.35); pouch(px, cy - 100 - 40 * up + bob, 1.0 + 0.25 * up, 0, cols[i]);
          if (t > PK[i]) { chip(fats[i], px, cy - 290 - 50 * up, pop(t, PK[i] + 0.1) * (1 - seg(t, Le(17) + 0.1, Le(17) + 0.4)), { color: cols[i], fg: '#fff', size: 44 });
            // cream level bar under each packet
            const bh = [150, 112, 75][i] * seg(t, PK[i] + 0.1, PK[i] + 0.6); rr(px - 22, cy + 240 - bh, 44, bh, 12); fo(cols[i], 4); }
          if (t > w(0, 17)) chip(pr[i], px, cy + 60, pop(t, w(0, 17) + 0.12 * (2 - i)), { color: '#F5D33C', size: 46 }); }
        // cream flash from step 2 into each packet (line 17 setup) — gold streaks
        if (t > PK[0] && t < Le(16) + 0.3) for (let i = 0; i < 3; i++) { const k = seg(t, PK[i], PK[i] + 0.5); if (k > 0 && k < 1) F.addGlow(SHOP - 360 + i * 230, cy - 140, 160, '255,214,110', 0.8 * Math.sin(PI * k)); }
      }

      // chips
      const ch = chip;
      if (t > w(3, 1) && t < Le(1) + 0.3) { const a = 1 - seg(t, Le(1), Le(1) + 0.3); K.icon('clock', -110, G - 720, 0.75 * pop(t, w(3, 1)) * a, { t: t * 6 }); }
      if (t > POUR3 - 0.2 && t < Le(3) + 0.3) ch('FAT ✓', SOC + 310, G - 520, pop(t, POUR3 + 0.4) * (1 - seg(t, Le(3), Le(3) + 0.3)), { color: '#9BE15D', size: 40 });
      if (t > COLD4 && t < Le(4) + 0.3) ch('4°C', CHL - 120, G - 640, pop(t, COLD4 + 0.6) * (1 - seg(t, Le(4), Le(4) + 0.3)), { color: '#7FD3FF', size: 64 });
      if (t > BRR && t < Le(4) + 0.3) ch('ப்ர்ர்ர்!', CHL - 640, G - 820, pop(t, BRR) * (1 - seg(t, Le(4), Le(4) + 0.3)), { color: '#fff', size: 50 });
      if (t > CREAM && t < Le(6) + 0.3) { const a = 1 - seg(t, Le(6), Le(6) + 0.3); ch('CREAM', SEP + 380, G - 980, pop(t, CREAM + 0.3) * a, { color: '#FFD66E', size: 44 }); ch('பால்', SEP - 380, G - 620, pop(t, CREAM + 0.5) * a, { color: '#E6F2FF', size: 44 }); }
      if (t > TIMER && t < L(10) + 0.2) { const k = seg(t, TIMER, TIMER + 1.3), n = Math.max(0, Math.round(15 * (1 - k))); ch(`${n} s`, PAST + 250, G - 900, pop(t, TIMER) * (1 - seg(t, L(10), L(10) + 0.2)), { color: '#FF9F43', size: 60 }); }
      if (t > HEAT && t < L(10) + 0.2) ch('72°C', PAST - 250, G - 900, pop(t, HEAT + 0.3) * (1 - seg(t, L(10), L(10) + 0.2)), { color: '#E5484D', fg: '#fff', size: 60 });
      if (t > OUCH && t < Le(9) + 0.2) ch('ஆ!', PAST - 760, G - 900, pop(t, OUCH) * (1 - seg(t, Le(9), Le(9) + 0.2)), { color: '#E5484D', fg: '#fff', size: 60 });
      if (t > CHILL10 && t < Le(10) + 0.3) ch('4°C', PAST + 250, G - 900, pop(t, CHILL10 + 0.3) * (1 - seg(t, Le(10), Le(10) + 0.3)), { color: '#7FD3FF', size: 60 });
      for (let i = 0; i < 3; i++) if (t > TAK[i] && t < RAIN + 0.3) ch('டக்!', CONV1 - 260 + i * 170, G - 720 - i * 50, pop(t, TAK[i]) * (1 - seg(t, RAIN, RAIN + 0.3)), { color: '#F5D33C', size: 52 });
      if (t > w(1, 14) && t < L(15) + 0.2) ch('காலை 5 மணி', SHOP + 300, G - 1350, pop(t, w(1, 14)) * (1 - seg(t, L(15), L(15) + 0.2)), { color: '#FFB547', size: 44 });

      // callouts
      const CALL = [
        ['SOCIETY', w(4, 3), [SOC - 200, G - 560], -160, -150, Le(3)],
        ['CHILLER', w(2, 4), [CHL - 200, G - 440], -170, -160, Le(4)],
        ['CREAM SEPARATOR', w(2, 6), [SEP, G - 560], 0, -330, SPIN + 0.4],
        ['PASTEURIZER', w(1, 9) + 0.3, [PAST + 120, G - 600], 140, -200, OUCH - 0.2],
        ['PACKING MACHINE', FILM, [PACK - 40, G - 1060], 160, -150, TUBE + 0.2],
      ];
      for (const [txt, a, [x, y], dx, dy, until] of CALL) { if (t < a || t > until + 0.4) continue; callout(txt, x, y, seg(t, a, a + 0.7), { dx, dy, a: 1 - seg(t, until, until + 0.4) }); }
    },
    ui(lt, d, t) {
      if (window.OP?.coverMode) { coverScene(); return; }
      // night → dawn tint at the cold room (line 14)
      { const k = t > L(14) - 0.1 && t < SHOPT + 0.8 ? seg(t, L(14) - 0.1, L(14) + 0.2) * (1 - seg(t, SHOPT, SHOPT + 0.8)) : 0; if (k > 0) { ctx.save(); ctx.globalAlpha = 0.35 * k; ctx.fillStyle = '#14204A'; ctx.fillRect(0, 0, W, H); ctx.restore(); } }
      // germ magnifier (lines 8 and 10)
      { const a8 = t > L(8) - 0.05 && t < L(9) ? pop(t, L(8) + 0.2, 0.4) * (1 - seg(t, Le(8) - 0.1, L(9))) : 0;
        const a10 = t > L(10) - 0.05 && t < w(2, 10) + 0.3 ? pop(t, L(10) - 0.05, 0.3) * (1 - seg(t, w(2, 10), w(2, 10) + 0.3)) : 0;
        const a = Math.max(a8, a10);
        if (a > 0.01) { const cx = 540, cy = 1000, R = 330 * a;
          ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip(); ctx.fillStyle = a10 > 0 ? '#FFF6E8' : '#F4F2EA'; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
          for (let k = 0; k < 12; k++) { const ang = rnd(k) * TAU + t * 0.3, d = Math.sqrt(rnd(k + 5)) * 230, gx = cx + Math.cos(ang) * d, gy = cy + Math.sin(ang) * d;
            if (a10 > 0) { const kk = seg(t, KILL + k * 0.04, KILL + k * 0.04 + 0.25); if (kk < 1) germ(gx, gy, 44, t, k, 1, 1 + 0.6 * kk); if (kk > 0 && kk < 1) K.boom(gx, gy, kk, { r: 60, word: '' }); }
            else germ(gx, gy, 44, t, k, 1, pop(t, GERMS - 0.4 + k * 0.05, 0.3)); }
          ctx.restore(); circle(cx, cy, R, null, C.ink, 22); circle(cx, cy, R, null, '#C9D0DC', 12);
          if (a8 > 0) { ctx.font = font(54, 900); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.strokeText('கிருமி!', cx, cy + R + 70); ctx.fillText('கிருமி!', cx, cy + R + 70); } } }
      // hook counter (outgoing picture of the iris keeps it)
      if (t < IR0) counter(t, 1);
      // iris: line 1 opens in a circle that grows out of the cow's nose, over the still-running hook picture
      if (t >= IR0 && t < IR1) {
        const k = eio(seg(t, IR0, IR1)), c = camAt(t), hb = 6 * Math.sin(t * 1.3);
        const nxw = COW + 270 - 70 * Math.sin(0.25), nyw = G - 440 + hb + 70 * Math.cos(0.25);
        const nx = 540 + (nxw - c.x) * c.z, ny = 960 + (nyw - c.y) * c.z, R = 20 + 2300 * k;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(nx + R, ny); ctx.arc(nx, ny, R, 0, TAU); ctx.clip('evenodd');
        const keep = { x: CAM.x, y: CAM.y, z: CAM.z }; CAM.x = HOOK.x + Math.sin(t * 0.37) * 6; CAM.y = HOOK.y + Math.cos(t * 0.29) * 5; CAM.z = HOOK.z;
        FORCE_HOOK = true; background(t); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(CAM.z, CAM.z); ctx.translate(-CAM.x, -CAM.y); shot.draw(lt, d, t); ctx.restore(); FORCE_HOOK = false;
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; F.vignette(); counter(t, 1);
        ctx.restore(); CAM.x = keep.x; CAM.y = keep.y; CAM.z = keep.z;
        circle(nx, ny, R, null, C.ink, 24); circle(nx, ny, R, null, '#FFFFFF', 10);
      }
      // line 2: top-down map of the route
      mapView(t);
      // whip streaks
      for (const a of WHIPS) { const k = seg(t, a, a + 0.5); if (k > 0 && k < 1) { ctx.save(); ctx.globalAlpha = 0.5 * Math.sin(PI * k); for (let j = 0; j < 14; j++) { const y = 200 + rnd(j + a) * 1500; line([[rnd(j * 2 + a) * 600, y], [rnd(j * 2 + a) * 600 + 500, y]], 'rgba(255,255,255,0.8)', 6 + rnd(j) * 8); } ctx.restore(); } }
    },
  };

  // ── the host ──
  const HH = 700;
  const shadowAt = (x, y, k = 1) => F.shadow(x, y + 6, 300 * k, 0.5 * k);
  function juggle(t, x) { for (let j = 0; j < 3; j++) { const ph = ((t * 1.6 + j / 3) % 1), side = Math.floor(t * 1.6 + j / 3) % 2 ? 1 : -1; const px = x + side * lerp(-110, 110, ph), py = G - 640 - 360 * Math.sin(PI * ph); pouch(px, py, 0.55, t * 4 + j, '#2F6FD6'); } }
  function drawHost(t) {
    let o = null;
    const H0 = { h: HH, t, talk: 0, dir: 1, mood: 'happy', pose: 'idle' };
    if (FORCE_HOOK || t < L(1) - 0.05 || t > L(18) + 0.1) { const x = PACK + 220; o = { ...H0, x, y: G, pose: 'cheer', mood: 'laugh', jump: 18 * Math.abs(Math.sin(t * 5)) }; shadowAt(x, G, 1); K.host(o); juggle(t, x); return; }
    if (t < L(3) - 0.05) {                       // line 1-2: sniffs the warm can, stink, recoils
      const x = -450, st = t > STINK; o = { ...H0, x: st ? x - 60 * eo(seg(t, STINK, STINK + 0.3)) : x, y: G, pose: st ? 'scared' : 'think', mood: st ? 'sad' : 'think', lean: st ? -0.15 : 0.25, sweat: st, rot: st ? -0.12 * Math.sin(PI * seg(t, STINK, STINK + 0.6)) : 0 };
      if (st) { for (let k = 0; k < 5; k++) { const ph = ((t - STINK) * 0.8 + k / 5) % 1; puffCloud(-260 + 30 * Math.sin(k + t * 3), G - 380 - 260 * ph, 40 + 50 * ph, 0.7 * (1 - ph), '140,190,80', k); } }
      shadowAt(o.x, G); K.host(o); return; }
    if (t < L(4) - 0.05) {                       // line 3: carries a can to the society and pours
      const x = lerp(-200, SOC + 30, eio(seg(t, L(3) + 0.2, POUR3 - 0.2))), mv = t > L(3) + 0.2 && t < POUR3 - 0.2;
      o = { ...H0, x, y: G, pose: mv ? 'run' : 'idle', walk: mv ? t * 13 : undefined, mood: 'happy' };
      if (t < POUR3) o.hold = (hx, hy) => can(hx, hy + 60, 0.55);
      else { o.hands = [null, [SOC + 140, G - 400]]; o.hold = (hx, hy) => { ctx.save(); ctx.translate(hx, hy); ctx.rotate(-1.2 * seg(t, POUR3, POUR3 + 0.3)); can(0, 60, 0.55); ctx.restore(); const k = seg(t, POUR3 + 0.2, POUR3 + 0.4) * (1 - seg(t, Le(3), Le(3) + 0.2)); if (k > 0) line([[hx + 50, hy + 10], [SOC + 160, G - 380]], 'rgba(250,250,244,0.95)', 16 * k); }; }
      shadowAt(x, G); K.host(o); return; }
    if (t < L(5) - 0.05) {                       // line 4: leans on the chiller, freezes, shivers
      const fr = t > BRR, x = CHL - 440 + (fr ? 5 * Math.sin(t * 70) : 0);
      o = { ...H0, x, y: G, pose: fr ? 'scared' : 'idle', mood: fr ? 'scared' : 'happy', hands: fr ? [null, null] : [null, [CHL - 330, G - 330]], squash: fr ? 0.96 : 1 };
      shadowAt(CHL - 440, G); K.host(o);
      if (fr) { ctx.save(); ctx.globalAlpha = 0.45 * seg(t, BRR, BRR + 0.4); ell(x, G - 350, 170, 360, 'rgba(190,230,255,0.9)'); ctx.restore(); for (let k = 0; k < 8; k++) { const ph = (t * 0.7 + k / 8) % 1; const sx = x - 150 + rnd(k) * 300, sy = G - 780 + ph * 500; line([[sx - 10, sy], [sx + 10, sy]], '#fff', 4); line([[sx, sy - 10], [sx, sy + 10]], '#fff', 4); } }
      return; }
    if (t < ARRIVE + 0.25) {                     // line 5: rides on top of the tanker (all the way to the dairy)
      const tx = tankX(t); o = { ...H0, x: tx - 340, y: G - 470, sit: true, pose: t > DRIVE ? 'cheer' : 'wave', mood: 'laugh', lean: t > DRIVE && t < ARRIVE ? 0.2 : 0 };
      K.host(o); return; }
    if (t < L(7) - 0.05) {                       // line 6: watches the separator spin, gets dizzy
      const mvk = seg(t, ARRIVE + 0.25, ARRIVE + 1.0), mv = mvk > 0 && mvk < 1, x = lerp(SEP - 1250, SEP - 560, eio(mvk));   // runs in from the tanker
      o = { ...H0, x, y: G, walk: mv ? t * 13 : undefined, pose: mv ? 'run' : t > SPIN ? 'scared' : 'point', mood: t > SPIN + 0.4 ? 'dizzy' : 'wow', dizzy: t > SPIN + 0.4, rot: t > SPIN + 0.4 ? 0.08 * Math.sin(t * 6) : 0 };
      shadowAt(x, G); K.host(o); return; }
    if (t < L(8) - 0.05) {                       // line 7: tips a jug of cream into the funnel, spout over the funnel
      const x = STD - 470, fx = STD - 300, fy = G - 380;
      const tilt = 1.35 * eio(seg(t, JUG - 0.2, JUG + 0.2)) * (1 - eio(seg(t, Le(7) - 0.15, Le(7) + 0.15)));
      o = { ...H0, x, y: G, pose: 'idle', mood: 'sure', hands: [null, [fx - 105, fy - 140]] };
      o.hold = (hx, hy) => {
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt);
        ctx.beginPath(); ctx.moveTo(18, -72); ctx.bezierCurveTo(-18, -72, -18, -8, 18, -8); ctx.strokeStyle = C.ink; ctx.lineWidth = 16; ctx.stroke(); ctx.strokeStyle = '#F7F4EE'; ctx.lineWidth = 8; ctx.stroke();   // handle in the hand
        ctx.beginPath(); ctx.moveTo(18, -90); ctx.lineTo(88, -90); ctx.lineTo(106, -104); ctx.lineTo(92, -74); ctx.lineTo(86, 10); ctx.lineTo(20, 10); ctx.closePath(); fo('#F7F4EE', 5);
        ctx.save(); ctx.clip(); ctx.rotate(-tilt); ctx.fillStyle = '#FFD66E'; ctx.fillRect(-200, lerp(-10, -60, tilt / 1.35), 400, 300); ctx.restore();   // cream stays level as it tips
        ctx.beginPath(); ctx.moveTo(18, -90); ctx.lineTo(88, -90); ctx.lineTo(106, -104); ctx.lineTo(92, -74); ctx.lineTo(86, 10); ctx.lineTo(20, 10); ctx.closePath(); fo(null, 5);
        ctx.restore();
        const c = Math.cos(tilt), sn = Math.sin(tilt), sx = hx + 106 * c + 104 * sn, sy = hy + 106 * sn - 104 * c;
        if (tilt > 1.1 && t < Le(7) - 0.1) { ctx.beginPath(); ctx.moveTo(sx - 6, sy); ctx.quadraticCurveTo(sx + 4, sy + 20, fx + 2, fy + 12); ctx.lineTo(fx + 14, fy + 12); ctx.quadraticCurveTo(sx + 14, sy + 20, sx + 6, sy); ctx.closePath(); fo('#FFD66E', 3); }
      };
      shadowAt(x, G); K.host(o); return; }
    if (t < L(9) - 0.05) {                       // line 8: peers at the sight glass, scared of the germs
      const x = STD - 330; o = { ...H0, x, y: G, pose: t > GERMS ? 'scared' : 'point', mood: t > GERMS ? 'scared' : 'think', sweat: t > GERMS };
      shadowAt(x, G); K.host(o); return; }
    if (t < L(11) - 0.05) {                      // line 9-10: touches the hot pipe, OUCH, then thumbs up
      const px = PAST - 470, x = PAST - 700;
      if (t < OUCH) { o = { ...H0, x, y: G, pose: 'idle', mood: 'happy', hands: t > OUCH - 0.5 ? [null, [px, G - 320]] : [null, null] }; }
      else if (t < L(10)) { const k = seg(t, OUCH, OUCH + 0.5); o = { ...H0, x: x - 60 * eo(k), y: G, jump: 120 * Math.sin(PI * k), pose: 'scared', mood: 'scared', sweat: true };
        for (let j = 0; j < 3; j++) { const ph = ((t - OUCH) * 1.5 + j / 3) % 1; puffCloud(px + 20 * j, G - 330 - 160 * ph, 25 + 30 * ph, 0.7 * (1 - ph)); } }
      else o = { ...H0, x: x - 60, y: G, pose: t > w(2, 10) ? 'thumbs' : 'cheer', mood: 'laugh' };
      shadowAt(o.x, G, o.jump ? 0.7 : 1); K.host(o); return; }
    if (t < L(13) - 0.05) {                      // line 11-12: presents the machine
      const x = PACK - 520; o = { ...H0, x, y: G, pose: t > SEAL ? 'thumbs' : 'present', mood: t > SEAL ? 'wow' : 'happy' };
      shadowAt(x, G); K.host(o); return; }
    if (t < L(14) + 0.3) {                       // line 13: tries to catch them, gets buried
      const x = CRATE - 40, k = seg(t, RAIN, RAIN + 0.3); o = { ...H0, x: lerp(PACK + 310, x, eio(seg(t, TAK[0], RAIN))), y: G, pose: t > RAIN ? 'scared' : 'carry', mood: t > RAIN ? 'scared' : 'laugh', sweat: t > RAIN };
      if (t < RAIN) o.hold = (hx, hy) => pouch(hx, hy - 30, 0.55, 0, '#2F6FD6');
      shadowAt(o.x, G); K.host(o); return; }
    if (t < SHOPT) return;                       // cold room: he's still under the pile (off camera)
    // shop: customer at the counter
    { const x = SHOP - 760; o = { ...H0, x, y: G, pose: t < L(16) ? 'wave' : t < L(17) ? 'point' : t < PAY ? 'think' : 'shrug', mood: t < PAY ? (t > L(16) ? 'wow' : 'happy') : 'sad', mirror: false };
      if (t > PAY) { o.hold = (hx, hy) => { rr(hx - 40, hy - 30, 80, 56, 8); fo('#6B4A32', 4); const k = seg(t, PAY + 0.1, PAY + 1.3); if (k > 0) { const mx = hx + 60 * k + 20 * Math.sin(t * 20), my = hy - 40 - 220 * k; ell(mx - 14, my, 16, 8, '#B8A99A', 0.5 + 0.5 * Math.sin(t * 30), C.ink, 3); ell(mx + 14, my, 16, 8, '#B8A99A', -0.5 - 0.5 * Math.sin(t * 30), C.ink, 3); circle(mx, my, 7, '#6B5B4D'); } }; }
      shadowAt(x, G); K.host(o); }
  }

  // ── sound ──
  // hook: machine rhythm + packets thudding into the crate, counter ticking
  const machineCues = (a, b) => { for (let k = 0; k < EM.length; k++) { const e = EM[k]; if (e < a || e > b) continue; cue(e, 'tick', { gain: 0.2 }); cue(e + 0.03, 'steam', { dur: 0.15, gain: 0.12 }); const land = e + 0.35 + (CONV1 - JX - 120) / 900 + 0.42; if (land < b + 0.4) cue(land, 'thump', { gain: 0.28 }); } };
  machineCues(-1, L(1) - 0.2);
  cue(0, 'motor', { dur: L(1), gain: 0.18 }); cue(0.1, 'sparkle', { dur: 2.6, gain: 0.35 });
  for (let k = 0; k < 8; k++) cue(0.15 + k * 0.33, 'click', { gain: 0.15 });
  // line 1: whip to the village, sniff, stink
  cue(IR0, 'poof', { gain: 0.6 }); cue(IR0, 'whoosh', { dur: 0.55, gain: 0.45 }); cue(IR0 + 0.03, 'pop', { gain: 0.55 }); cue(L(1) + 0.3, 'birds', { dur: 5, gain: 0.45 }); cue(STINK - 0.4, 'sniff', { gain: 0.7 }); cue(STINK, 'poof', { gain: 0.5 }); cue(STINK + 0.15, 'cough', { gain: 0.6 }); cue(w(3, 1), 'pop', { gain: 0.5 });
  // line 2: zoom out, route draws, three chips
  cue(L(2) - 0.05, 'whoosh', { dur: 0.7, gain: 0.7 }); cue(L(2) + 0.2, 'sparkle', { dur: 1.4, gain: 0.45 }); for (let i = 1; i <= 3; i++) cue(w(i, 2) + (i === 1 ? 0.1 : 0), 'pop', { gain: 0.7 });
  // line 3: village, cow, carry, pour
  cue(L(3) - 0.1, 'whoosh', { dur: 0.6, gain: 0.7 }); cue(L(3) + 0.4, 'file', { src: 'sfx/moo.wav', gain: 0 }); cue(L(3) + 0.3, 'trumpet', { dur: 0.9, gain: 0.0 });
  for (let k = 0; k < 6; k++) cue(L(3) + 0.3 + k * 0.32, 'paw', { gain: 0.35 });
  cue(POUR3 + 0.1, 'pour', { dur: Le(3) - POUR3, gain: 0.6 }); cue(POUR3 + 0.4, 'ding', { gain: 0.45 }); cue(w(4, 3), 'pop', { gain: 0.5 });
  // line 4: chiller hum, frost, brrr
  cue(L(4) - 0.05, 'whoosh', { dur: 0.6, gain: 0.6 }); cue(L(4), 'hum', { dur: dur4(), f: 60, gain: 0.45 }); cue(COLD4, 'wind', { dur: 1.6, gain: 0.5 }); cue(COLD4 + 0.6, 'pop', { gain: 0.5 }); cue(BRR, 'sparkle', { dur: 1.0, gain: 0.5 }); cue(BRR + 0.1, 'boing', { gain: 0.35 });
  function dur4() { return Le(4) - L(4) + 0.2; }
  // line 5: hose, tanker drives
  cue(L(5), 'pour', { dur: DRIVE - L(5), gain: 0.4 }); cue(DRIVE - 0.2, 'motor', { dur: ARRIVE - DRIVE + 0.6, rattle: 0.5, gain: 0.7 }); cue(DRIVE, 'whoosh', { dur: 1.0, gain: 0.6 }); cue(ARRIVE, 'screech', { dur: 0.4, f: 1800, gain: 0.35 }); cue(ARRIVE + 0.2, 'gasrush', { dur: 0.4, gain: 0.35 });
  // line 6: separator spins up
  cue(ARRIVE, 'whoosh', { dur: 0.6, gain: 0.6 }); for (let k = 0; k < 5; k++) cue(ARRIVE + 0.3 + k * 0.15, 'paw', { gain: 0.35 }); cue(SPIN - 0.6, 'turbine', { dur: Le(6) - SPIN + 1.0, rise: 0.8, gain: 0.6 }); cue(CREAM, 'pour', { dur: 1.2, gain: 0.45 }); cue(SPIN + 0.4, 'boing', { gain: 0.3 }); cue(w(2, 6), 'pop', { gain: 0.5 });
  // line 7: jug pours cream
  cue(L(7) - 0.05, 'whoosh', { dur: 0.5, gain: 0.5 }); cue(JUG + 0.2, 'pour', { dur: Le(7) - JUG - 0.2, gain: 0.55 });
  // line 8: magnifier, germs giggle
  cue(L(8), 'whoosh', { dur: 0.5, gain: 0.5 }); for (let k = 0; k < 6; k++) cue(GERMS - 0.4 + k * 0.1, 'pop', { gain: 0.35 }); cue(GERMS, 'heartbeat', { gain: 0.5 });
  // line 9: plates heat up, timer, ouch
  cue(L(9) - 0.05, 'whoosh', { dur: 0.5, gain: 0.5 }); cue(HEAT, 'fry', { dur: L(10) - HEAT, gain: 0.35 }); cue(HEAT, 'hum', { dur: Le(10) - HEAT, f: 90, gain: 0.35 });
  for (let k = 0; k < 8; k++) cue(TIMER + k * 0.16, 'tick', { gain: 0.6 }); cue(TIMER + 1.3, 'ding', { gain: 0.6 });
  cue(OUCH, 'steam', { dur: 0.8, gain: 0.7 }); cue(OUCH + 0.05, 'boing', { gain: 0.5 }); cue(OUCH + 0.4, 'thump', { gain: 0.5 });
  // line 10: germs pop, cools
  for (let k = 0; k < 12; k++) cue(KILL + k * 0.04, 'pop', { gain: 0.45 }); cue(CHILL10, 'wind', { dur: 1.2, gain: 0.5 }); cue(CHILL10 + 0.3, 'pop', { gain: 0.5 }); cue(w(2, 10), 'sparkle', { dur: 0.8, gain: 0.4 });
  // line 11-12: film unwinds, tube forms, fill, seal, cut
  cue(L(11) - 0.05, 'whoosh', { dur: 0.6, gain: 0.6 }); cue(FILM, 'ratchet', { dur: 1.6, gain: 0.4 }); cue(FILM, 'pop', { gain: 0.5 }); cue(TUBE - 0.3, 'metalslide', { dur: 0.8, gain: 0.5 });
  cue(FILL, 'pour', { dur: SEAL - FILL - 0.1, rise: 1, gain: 0.6 }); cue(SEAL - 0.05, 'clank', { gain: 0.7 }); cue(SEAL, 'steam', { dur: 0.5, gain: 0.6 }); cue(CUT, 'click', { gain: 0.8 }); cue(CUT + 0.05, 'tick', { gain: 0.6 }); cue(CUT + 0.4, 'thump', { gain: 0.5 });
  // line 13: tak tak tak, rain, buried
  cue(L(13) - 0.05, 'whoosh', { dur: 0.5, gain: 0.5 });
  TAK.forEach((x) => { cue(x - 0.05, 'clunk', { gain: 0.6 }); cue(x, 'thump', { gain: 0.7 }); });
  cue(RAIN, 'motor', { dur: Le(13) - RAIN + 0.4, gain: 0.5 }); for (let k = 0; k < 20; k++) cue(RAIN + 0.1 + k * 0.09, 'thump', { gain: 0.4 + 0.2 * rnd(k) }); cue(RAIN + 0.5, 'boing', { gain: 0.4 });
  // line 14: cold room door, whip to the shop at dawn
  cue(L(14) - 0.05, 'whoosh', { dur: 0.5, gain: 0.6 }); cue(L(14) + 0.05, 'metalslide', { dur: 0.4, gain: 0.5 }); cue(L(14), 'wind', { dur: 0.7, gain: 0.35 }); cue(SHOPT, 'whoosh', { dur: 0.6, gain: 0.7 }); cue(SHOPT + 0.3, 'birds', { dur: Le(15) - SHOPT, gain: 0.6 });
  // line 15-16: packets pop with their numbers
  cue(L(15) - 0.05, 'whoosh', { dur: 0.5, gain: 0.5 }); cue(w(2, 15), 'sparkle', { dur: 0.7, gain: 0.45 });
  PK.forEach((x) => { cue(x, 'pop', { gain: 0.75 }); cue(x + 0.1, 'ding', { gain: 0.4 }); });
  // line 17: price tags, the wallet empties, a moth flutters out
  for (let i = 0; i < 3; i++) cue(w(0, 17) + 0.12 * (2 - i), 'pop', { gain: 0.6 }); cue(PAY, 'file', { src: 'sfx/coins.wav', gain: 0 }); cue(PAY, 'click', { gain: 0.6 }); cue(PAY + 0.15, 'rustle', { gain: 0.6 }); cue(PAY + 0.3, 'boing', { gain: 0.35 });
  // line 18: whip back to the start, machine running again
  cue(L(18) + 0.1, 'whoosh', { dur: 0.7, gain: 0.8 }); machineCues(L(18) + 0.6, T.dur); cue(L(18) + 0.6, 'motor', { dur: T.dur - L(18) - 0.6, gain: 0.18 });

  const steps = script.lines.map((ln, i) => ({ id: `L${String(i).padStart(2, '0')}`, at: L(i), note: (ln.pill ? `[${ln.pill[0]}] ${ln.pill[1]} · ` : '') + ln.text.slice(0, 40) }));
  return { shots: [shot], cues: CUES.filter((c) => !(c.type === 'file' || c.gain === 0)), steps };
}
