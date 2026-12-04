// HOW DOES A MOTORBIKE WORK? (Tamil): the template example of the BUILD-IT style.
// ONE continuous world (a workshop) and ONE camera path: no cuts. Problem → fix, one part at a time, on the same machine.
// The narrator is a voice-over; the stickman is a CHARACTER in the world (no lip-sync), acting and clowning.
// World mode: buildShots returns ONE shot with camAt(t) (the camera), bg(t) (parallax background), draw() (the world, in
// world units) and ui() (screen-space extras); main.js adds the pills (script.json "pill"), vignette and grain.
// Timing: L(i) / Le(i) line start / end · Wn(n, i) the n-th word of line i · Bt(i) the silent beat after line i ({ s, e }).
// Sound: cue(t, type, { gain, dur }).
import { ctx, setCtx, W, H, C, TAU, clamp, lerp, seg, eo, eio, eob, pop, ease, rnd, rr, circle, ell, line, fo, text, CAM, camPath, layer, BRAND } from './core/lib.js';
import { L, Le, Wn, Bt, T } from './core/timing.js';
import * as K from './core/kit.js';
import * as F from './core/fx.js';
import { callout, chip } from './core/ui.js';

const G = K.GROUND, PI = Math.PI;

// ───────────── the workshop (painted once, out of focus) ─────────────
let DECOR = null, POSTER = null;
// the channel banner on the back wall: logo + BRAND.name (last word glowing cyan) + the orange BRAND.tag pill when the channel has one
function buildPoster() {
  POSTER = F.blurred(700, 400, (g) => {
    const keep = ctx; setCtx(g);
    rr(20, 20, 660, 360, 22); { const bg = g.createLinearGradient(0, 20, 0, 380); bg.addColorStop(0, '#0C2A30'); bg.addColorStop(1, '#061619'); fo(bg, 8, '#11171A'); }
    g.save(); rr(20, 20, 660, 360, 22); g.clip(); g.strokeStyle = 'rgba(95,230,245,0.07)'; g.lineWidth = 2; g.beginPath();
    for (let x = 20; x < 680; x += 36) { g.moveTo(x, 20); g.lineTo(x, 380); } for (let y = 20; y < 380; y += 36) { g.moveTo(20, y); g.lineTo(680, y); } g.stroke();
    const gl = g.createRadialGradient(400, 190, 10, 400, 190, 330); gl.addColorStop(0, 'rgba(95,230,245,0.18)'); gl.addColorStop(1, 'rgba(95,230,245,0)'); g.fillStyle = gl; g.fillRect(20, 20, 660, 360);
    g.strokeStyle = 'rgba(95,230,245,0.25)'; g.lineWidth = 3; g.beginPath(); 
    g.restore();
    if (BRAND.logo) { g.save(); g.beginPath(); g.arc(110, 200, 66, 0, TAU); g.clip(); g.drawImage(BRAND.logo, 44, 134, 132, 132); g.restore(); circle(110, 200, 66, null, '#5FE6F5', 5); }
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '900 74px Inter, NotoTamil';
    const ty = BRAND.tag ? 150 : 200; if (!BRAND.tag) g.font = '900 86px Inter, NotoTamil';
    const nw = BRAND.name.split(' '), last = nw.pop(), head = nw.length ? nw.join(' ') + ' ' : '';
    { const fs = BRAND.tag ? 74 : 86, fit = 455 / g.measureText(head + last).width; if (fit < 1) g.font = `900 ${Math.floor(fs * fit)}px Inter, NotoTamil`; }
    g.fillStyle = '#F4F7F8'; g.fillText(head, 205, ty); const w1 = g.measureText(head).width;
    g.save(); g.shadowColor = 'rgba(95,230,245,0.85)'; g.shadowBlur = 24; g.fillStyle = '#5FE6F5'; g.fillText(last, 205 + w1, ty); g.restore();
    if (BRAND.tag) { rr(205, 212, 190, 76, 38); { const tg = g.createLinearGradient(0, 212, 0, 288); tg.addColorStop(0, '#FFC85C'); tg.addColorStop(1, '#F59E1B'); fo(tg, 0); }
      g.font = '900 46px Inter, NotoTamil'; g.textAlign = 'center'; g.fillStyle = '#2A1500'; g.fillText(BRAND.tag, 300, 254); }
    setCtx(keep);
  }, 1.2);
}
function buildDecor() {
  buildPoster();
  DECOR = F.blurred(3800, 1900, (g) => {
    const keep = ctx; setCtx(g); g.translate(1300, 450);
    // window with warm daylight (left)
    rr(-800, 120, 520, 620, 18); fo('#5B4636', 10, '#2A211B');
    const sky = g.createLinearGradient(0, 140, 0, 720); sky.addColorStop(0, '#FFE3B0'); sky.addColorStop(1, '#F7B985'); g.fillStyle = sky;
    for (const [x, y] of [[-775, 145], [-535, 145], [-775, 445], [-535, 445]]) g.fillRect(x, y, 230, 280);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(-760, 160); g.lineTo(-700, 160); g.lineTo(-770, 300); g.lineTo(-770, 220); g.fill();
    // shelf with cans and boxes
    rr(-160, 250, 680, 26, 6); fo('#7A5A40', 6, '#2A211B');
    [['#D8343F', -130, 90], ['#3D8BFD', -40, 120], ['#F5A524', 60, 80], ['#3DBE6A', 150, 100]].forEach(([c, x, h]) => { rr(x, 250 - h, 74, h, 10); fo(c, 6, '#1D1E24'); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 10, 260 - h, 12, h - 24); });
    rr(270, 120, 210, 130, 8); fo('#C99A63', 6, '#2A211B'); line([[270, 160], [480, 160]], '#9C7445', 6);
    // pegboard with tools (right)
    rr(1180, 220, 760, 560, 16); fo('#B58B5E', 8, '#2A211B'); g.fillStyle = 'rgba(60,40,25,0.55)';
    for (let x = 1215; x < 1930; x += 40) for (let y = 255; y < 770; y += 40) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    const tool = (x, y, rot, fn) => { g.save(); g.translate(x, y); g.rotate(rot); fn(); g.restore(); };
    tool(1300, 480, 0.1, () => { rr(-16, -150, 32, 260, 12); fo('#8E95A3', 6, '#1D1E24'); circle(0, -170, 46, '#8E95A3', '#1D1E24', 6); circle(0, -185, 22, '#B58B5E'); });             // wrench
    tool(1460, 470, -0.08, () => { rr(-14, -60, 28, 240, 10); fo('#D8343F', 6, '#1D1E24'); rr(-80, -110, 160, 60, 10); fo('#5B606B', 6, '#1D1E24'); });                                  // hammer
    tool(1640, 500, 0.05, () => { rr(-90, -40, 180, 60, 8); fo('#D9DEE6', 6, '#1D1E24'); rr(-160, -50, 80, 80, 16); fo('#F5A524', 6, '#1D1E24'); });                                   // saw
    tool(1820, 470, 0.15, () => { line([[-20, -150], [0, 120]], '#1D1E24', 30); line([[-20, -150], [0, 120]], '#3D8BFD', 18); line([[30, -150], [0, 120]], '#1D1E24', 30); line([[30, -150], [0, 120]], '#3D8BFD', 18); });   // pliers
    // tyre stack and a toolbox on the floor line (far)
    for (let k = 0; k < 3; k++) { ell(-1080, 1180 - k * 110, 190, 70, '#26282E', 0, '#111', 8); ell(-1080, 1180 - k * 110, 90, 30, '#3A3D45'); }
    rr(2050, 1000, 380, 250, 18); fo('#D8343F', 8, '#1D1E24'); rr(2050, 1060, 380, 20, 0); fo('#9E1F28', 0); rr(2190, 960, 100, 50, 14); fo('#5B606B', 6, '#1D1E24');
    // skirting
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-1400, 1290, 4000, 30);
    setCtx(keep);
  }, 4);
}
function background(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#202A35'); g.addColorStop(0.6, '#33424E'); g.addColorStop(1, '#3B4A55'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  layer(0.45, () => {
    ctx.drawImage(DECOR, -1300, -450);
    ctx.drawImage(POSTER, 40, 360, 480, 274);
    // the hanging lamp (key light)
    line([[600, -900], [600, -40]], '#111', 8); ctx.beginPath(); ctx.moveTo(520, 40); ctx.lineTo(680, 40); ctx.lineTo(640, -40); ctx.lineTo(560, -40); ctx.closePath(); fo('#2E3A44', 6, '#111');
    F.addGlow(600, 50, 260, '255,214,150', 0.8);
  });
}
function floor() {
  const g = ctx.createLinearGradient(0, G - 110, 0, G + 900); g.addColorStop(0, '#4E433B'); g.addColorStop(0.1, '#6E5F53'); g.addColorStop(0.5, '#5A4D43'); g.addColorStop(1, '#2E2621');
  ctx.fillStyle = g; ctx.fillRect(-4000, G - 110, 9000, 6000);
  line([[-4000, G - 110], [5000, G - 110]], 'rgba(0,0,0,0.35)', 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 4; ctx.beginPath();
  for (let k = -16; k < 26; k++) { const x = k * 260; ctx.moveTo(x, G - 110); ctx.lineTo(x - 120, G + 900); } ctx.stroke();
  F.keyLight(620, G - 60, 1100, 0.10);
}

// ───────────── props for THIS video ─────────────
function cracker(x, y, s = 1, o = {}) {
  if (s <= 0.001) return; const t = o.t || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  const g = ctx.createLinearGradient(-48, 0, 48, 0); g.addColorStop(0, '#B3202B'); g.addColorStop(0.3, '#F0505A'); g.addColorStop(0.45, '#FF8A8F'); g.addColorStop(1, '#9E1F28');
  rr(-48, -110, 96, 200, 20); fo(g);
  ctx.save(); rr(-48, -110, 96, 200, 20); ctx.clip(); ctx.fillStyle = '#FFD23F'; ctx.fillRect(-60, -42, 130, 34); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(-60, -42, 130, 6); ctx.restore();
  rr(-48, -110, 96, 200, 20); fo(null);
  line([[0, -110], [12, -140], [-4, -165], [10, -188]], C.ink, 8);
  if (o.lit) { const k = 0.8 + 0.2 * Math.sin(t * 40); F.addGlow(10, -190, 90, '255,200,80', 0.9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 9; line([[10, -190], [10 + Math.cos(a) * 34 * k, -190 + Math.sin(a) * 34 * k]], i % 2 ? C.yellow : C.orange, 6); } }
  ctx.restore();
}
/** a polyline drawn up to fraction p of its length, as a metal pipe (ink outline + gradient-ish fill + highlight) */
function pipe(pts, w, p = 1, tone = '#7D8594', hi = '#C9D0DC') {
  if (p <= 0.001) return; const segs = []; let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); tot += l; }
  const out = [pts[0]]; let left = tot * clamp(p);
  for (let i = 0; i < segs.length && left > 0; i++) { const k = Math.min(1, left / segs[i]); out.push([lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]); left -= segs[i]; }
  line(out, C.ink, w + 14); line(out, tone, w); line(out.map(([x, y]) => [x - w * 0.18, y - w * 0.18]), hi, w * 0.22);
  return out[out.length - 1];
}
function arrowGlow(x1, y1, x2, y2, p, color = C.yellow, w = 26) { if (p <= 0) return; K.arrow(x1, y1, x2, y2, p, { color, w }); }

// ── THE ENGINE (cutaway, side view). Crank centre (EX, CY); piston top runs 660 (top) … 860 (bottom).
const EX = 640, CT = 520, CB = 1020, CY = 1180, CR = 100, RL = 330, BORE = 140, HY = 420;
const pinY = (th) => CY - (CR * Math.cos(th) + Math.sqrt(RL * RL - (CR * Math.sin(th)) ** 2));
const pyOf = (th) => pinY(th) - 90;
const IN_MOUTH = [330, 835], EX_END = [960, 905];
function engine(o) {
  const t = o.t || 0, st = o.stand ?? 1; if (st <= 0.001) return;
  const pyy = o.py, s = o.s ?? 1, [ox, oy] = o.at || [EX, CY];
  ctx.save(); ctx.translate(ox, oy - (1 - eob(clamp(st))) * 900); ctx.scale(s, s); ctx.translate(-EX, -CY); ctx.globalAlpha = clamp(st * 3);
  // stand legs + crankcase (cutaway window)
  if ((o.legs ?? 1) > 0.01) { ctx.save(); ctx.globalAlpha *= o.legs ?? 1; for (const x of [470, 770]) { rr(x, 1360, 44, 82, 6); fo(F.metal(x, 0, x + 44, 0, 'dark')); } rr(440, 1425, 400, 18, 6); fo('#2A2E37', 5); ctx.restore(); }
  rr(450, 1015, 380, 360, 46); fo(F.metal(450, 0, 830, 0, 'alu'));
  ell(560, 1045, 70, 10, 'rgba(255,255,255,0.35)');                                                                       // cast highlight
  for (const [bx, by] of [[478, 1045], [802, 1045], [478, 1345], [802, 1345]]) { circle(bx, by, 11, F.metal(bx - 11, 0, bx + 11, 0, 'steel'), C.ink, 3.5); }
  rr(492, 1052, 296, 286, 28); { const g = ctx.createRadialGradient(EX, CY, 40, EX, CY, 220); g.addColorStop(0, '#3E4554'); g.addColorStop(1, '#1C1F27'); fo(g, 5); }
  // crank (inside the case)
  const ck = o.crank ?? 0, th = o.th ?? PI, pin = [EX + CR * Math.sin(th), CY - CR * Math.cos(th)];
  if (ck > 0.001) { const r = 128 * eob(clamp(ck));
    ctx.save(); ctx.translate(EX, CY); ctx.rotate(th);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); fo(F.metal(-r, 0, r, 0, 'steel'), 6);
    ctx.beginPath(); ctx.arc(0, 0, r, 0.15 * PI, 0.85 * PI); ctx.closePath(); fo(F.metal(-r, 0, r, 0, 'iron'), 5);                  // counterweight (opposite the pin)
    for (let k = 0; k < 3; k++) circle(0, r * 0.62, r * 0.09, '#2A2E37', null); ctx.restore();
    circle(EX, CY, 30, F.metal(EX - 30, 0, EX + 30, 0, 'dark'), C.ink, 5); }
  // the bore
  const bul = o.bulge || 0;
  ctx.save(); if (bul) { ctx.translate(EX, (CT + CB) / 2); ctx.scale(1 + bul, 1 - bul * 0.25); ctx.translate(-EX, -(CT + CB) / 2); }
  { const g = ctx.createLinearGradient(EX - BORE, 0, EX + BORE, 0); g.addColorStop(0, '#262A33'); g.addColorStop(0.2, '#4C5462'); g.addColorStop(0.42, '#6A7383'); g.addColorStop(0.75, '#434A57'); g.addColorStop(1, '#22262E'); ctx.fillStyle = g; ctx.fillRect(EX - BORE, CT, BORE * 2, CB - CT);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; for (let k = 0; k < 6; k++) ctx.fillRect(EX - BORE + 40 + k * 9, CT, 3, CB - CT); }   // honing streaks
  if (o.fill) { ctx.save(); const fy = Math.min(pyy, CB); ctx.beginPath(); ctx.rect(EX - BORE, CT, BORE * 2, Math.max(0, fy - CT)); ctx.clip(); o.fill(EX - BORE, CT, EX + BORE, fy); ctx.restore(); }
  // rod (hangs straight down before the crank exists)
  const rd = o.rod ?? 0;
  if (rd > 0.001) { const a = [EX, pyy + 90], b = ck > 0.001 ? pin : [EX, pyy + 90 + RL * eo(clamp(rd))];
    ctx.save(); ctx.globalAlpha *= clamp(rd * 3); line([a, b], C.ink, 54); line([a, b], '#9AA3B2', 40); line([[a[0] - 8, a[1]], [b[0] - 8, b[1]]], '#DDE3EC', 9); circle(b[0], b[1], 22, F.metal(b[0] - 22, 0, b[0] + 22, 0, 'steel'), C.ink, 5); ctx.restore(); }
  // piston (a plain plate until o.plate turns it into a real piston: rings + pin)
  const pl = o.plate ?? 1;
  rr(EX - BORE + 8, pyy, BORE * 2 - 16, 150, 10); fo(F.metal(EX - BORE, 0, EX + BORE, 0, 'steel'));
  if (pl > 0.01) { ctx.save(); ctx.globalAlpha *= pl; for (const k of [18, 36, 54]) line([[EX - BORE + 10, pyy + k], [EX + BORE - 10, pyy + k]], '#5B606B', 5); circle(EX, pyy + 90, 20, F.metal(EX - 20, 0, EX + 20, 0, 'dark'), C.ink, 5); ctx.restore(); }
  if (o.pistonGlow) { ctx.save(); ctx.globalAlpha *= o.pistonGlow; rr(EX - BORE + 8, pyy, BORE * 2 - 16, 150, 10); ctx.strokeStyle = C.yellow; ctx.lineWidth = 12; ctx.stroke(); ctx.restore(); }
  // walls
  for (const x of [EX - BORE - 44, EX + BORE]) F.hatch(x, CT - 4, 44, CB - CT + 8);                                  // cut walls (cross-section)
  ctx.restore();
  if (o.cracks) { ctx.save(); ctx.globalAlpha *= clamp(o.cracks); for (const [x, y, d] of [[EX + BORE + 12, 640, 1], [EX - BORE - 16, 800, -1], [EX + BORE + 10, 880, 1]]) line([[x, y], [x + d * 26, y + 30], [x + d * 6, y + 58], [x + d * 34, y + 92]], '#E5484D', 7); ctx.restore(); }
  // cooling fins
  const fn = o.fins ?? 0;
  if (fn > 0.001) { const sl = (1 - eo(clamp(fn))) * 380; ctx.save(); ctx.globalAlpha *= clamp(fn * 2);
    for (let k = 0; k < 8; k++) { const y = CT + 26 + k * 58;
      rr(EX - BORE - 44 - 74 - sl, y, 78, 20, 6); fo(F.metal(0, y, 0, y + 20, 'alu', true), 5);
      rr(EX + BORE + 40 + sl, y, 78, 20, 6); fo(F.metal(0, y, 0, y + 20, 'alu', true), 5); }
    ctx.restore(); }
  // heat
  const ht = o.heat || 0;
  if (ht > 0.01) { ctx.save(); ctx.globalAlpha = ht * 0.55; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgb(255,80,20)'; ctx.fillRect(EX - BORE - 110, CT, BORE * 2 + 220, CB - CT); ctx.restore();
    F.addGlow(EX, 760, 520, '255,110,40', ht * 0.7);
    for (let k = 0; k < 5; k++) { const x = EX - 160 + k * 80, ph = t * 3 + k; ctx.save(); ctx.globalAlpha = ht * 0.6; const pts = []; for (let j = 0; j < 8; j++) pts.push([x + Math.sin(ph + j * 0.9) * 16, HY - 30 - j * 26 - ((t * 60) % 26)]); line(pts, 'rgba(255,200,150,0.8)', 6); ctx.restore(); } }
  // head with the valve ports (cutaway)
  const hd = o.head ?? 0;
  if (hd > 0.001) { ctx.save(); ctx.translate(0, -(1 - eob(clamp(hd))) * 700); ctx.globalAlpha *= clamp(hd * 3);
    rr(440, HY, 400, CT - HY + 8, 22); fo(F.metal(440, 0, 840, 0, 'alu')); F.hatch(452, HY + 14, 376, CT - HY - 14, { ink: 0, fill: 'rgba(0,0,0,0)' });
    if (fn > 0.001) for (let k = 0; k < 2; k++) { rr(450 + 0, HY - 30 - k * 0, 380, 22, 8); fo(F.metal(0, HY - 30, 0, HY - 8, 'steel', true), 5); }
    const port = (sd, open, on) => { if (on <= 0.001) return; ctx.save(); ctx.globalAlpha *= clamp(on * 2); const vx = EX + sd * 70;
      line([[vx, CT - 6], [EX + sd * 150, HY + 50], [sd < 0 ? 440 : 840, HY + 50]], '#14161C', 52);
      const vy = CT - 6 + open * 34; line([[vx, vy], [vx, HY - 40]], C.ink, 16); line([[vx, vy], [vx, HY - 40]], '#C9D0DC', 8);
      ctx.beginPath(); ctx.moveTo(vx - 40, vy + 6); ctx.lineTo(vx + 40, vy + 6); ctx.lineTo(vx + 14, vy - 10); ctx.lineTo(vx - 14, vy - 10); ctx.closePath(); fo(F.metal(vx - 40, 0, vx + 40, 0, 'steel'), 5);
      for (let k = 0; k < 4; k++) line([[vx - 16, HY - 40 + k * 12], [vx + 16, HY - 34 + k * 12]], '#5B606B', 4);                // spring
      ctx.restore(); };
    port(-1, o.vIn || 0, o.inOn || 0); port(1, o.vEx || 0, o.exOn || 0);
    ctx.restore(); }
  // intake pipe + air filter (left), exhaust pipe (right)
  if ((o.intake || 0) > 0.001) { pipe([[445, HY + 50], [360, HY + 50], [330, HY + 80], [330, 770]], 50, o.intake, '#6F7786', '#B7BEC9');
    if (o.intake > 0.85) { const k = eob(seg(o.intake, 0.85, 1)); ctx.save(); ctx.translate(330, 770); ctx.scale(k, k); rr(-52, 0, 104, 64, 16); fo(F.metal(-52, 0, 52, 0, 'dark')); for (let j = 0; j < 4; j++) line([[-40, 14 + j * 12], [40, 14 + j * 12]], '#6A7283', 4); ctx.restore(); } }
  if ((o.exhaust || 0) > 0.001) pipe([[835, HY + 50], [930, HY + 50], [960, HY + 80], [960, 900]], 52, o.exhaust, '#4A505C', '#8E95A3');
  // spark plug
  const pg = o.plug ?? 0;
  if (pg > 0.001) { const yy = HY - 120 - (1 - eo(clamp(pg))) * 500, tw = Math.sin(pg * 22) * (1 - pg) * 0.5;
    ctx.save(); ctx.translate(EX, yy); ctx.rotate(tw);
    rr(-20, -70, 40, 90, 12); fo('#F4F1EA', 6); line([[-20, -40], [20, -40]], '#CFCAC0', 4); line([[-20, -20], [20, -20]], '#CFCAC0', 4);
    circle(0, -84, 16, '#9AA3B2', C.ink, 5); rr(-34, 20, 68, 46, 8); fo(F.metal(-34, 0, 34, 0, 'steel'), 5);
    rr(-14, 66, 28, 70 + (CT - HY) * clamp(pg * 1.2), 4); fo('#8E96A6', 4);
    ctx.restore(); }
  // sprocket on the crank (chain stage)
  if ((o.sprocket || 0) > 0.001) { const r = 70 * eob(clamp(o.sprocket)); ctx.save(); ctx.translate(EX, CY); ctx.rotate(th * 1); ctx.beginPath();
    for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, rr2 = k % 2 ? r : r * 1.14; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); fo(F.metal(-r, 0, r, 0, 'gold'), 6); circle(0, 0, r * 0.35, '#2A2E37', C.ink, 5); ctx.restore(); }
  if (o.hl) { ctx.save(); ctx.globalAlpha = o.hl; ctx.setLineDash([26, 18]); rr(300, HY - 160, 700, 1000, 40); ctx.strokeStyle = o.hlColor || '#E5484D'; ctx.lineWidth = 14; ctx.stroke(); ctx.restore(); }
  ctx.restore();
  return { pin };
}
// what fills the combustion chamber
const mistDots = Array.from({ length: 54 }, (_, i) => [rnd(i), rnd(i + 70), i % 3 ? 0 : 1]);
const mist = (k, t, hot = 0) => (x0, y0, x1, y1) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = clamp(k);
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(255,230,140,${0.18 + hot * 0.3})`); g.addColorStop(1, `rgba(170,220,255,${0.18 + hot * 0.2})`); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (const [u, v, pet] of mistDots.slice(0, Math.round(54 * clamp(k)))) circle(lerp(x0 + 12, x1 - 12, u) + Math.sin(t * 5 + u * 20) * 5, lerp(y0 + 12, y1 - 12, v) + Math.cos(t * 4 + v * 20) * 5, pet ? 11 : 8, pet ? '#FFD23F' : '#CDEBFF', C.ink, 2.5);
  ctx.restore(); };
const fire = (k, t) => (x0, y0, x1, y1) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = clamp(k);
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#FFF3B0'); g.addColorStop(0.4, '#FFB13B'); g.addColorStop(1, '#F2542D'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 6; i++) { const fx = lerp(x0 + 20, x1 - 20, i / 5), fh = (y1 - y0) * (0.5 + 0.3 * Math.sin(t * 23 + i * 2)); ctx.beginPath(); ctx.moveTo(fx - 26, y1); ctx.quadraticCurveTo(fx - 30, y1 - fh * 0.6, fx, y1 - fh); ctx.quadraticCurveTo(fx + 30, y1 - fh * 0.6, fx + 26, y1); ctx.fillStyle = i % 2 ? '#FFE27A' : '#FF8A3B'; ctx.fill(); }
  ctx.restore(); };
const fumes = (k, t) => (x0, y0, x1, y1) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = clamp(k) * 0.95; ctx.fillStyle = 'rgba(120,118,128,0.55)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 10; i++) circle(lerp(x0 + 20, x1 - 20, rnd(i + 3)) + Math.sin(t * 2.5 + i) * 14, lerp(y0 + 20, y1 - 10, rnd(i + 8)) + Math.cos(t * 2 + i) * 10, 42, i % 2 ? '#8F8C98' : '#A9A6B1', 'rgba(29,30,36,0.5)', 3);
  ctx.restore(); };
const both = (...fs) => (x0, y0, x1, y1) => fs.forEach((f) => f && f(x0, y0, x1, y1));

/** a bicycle for the pedal demo: rear axle (x, y). Returns the pedal positions. */
function bicycle(x, y, ph, t, hl = 0) {
  const R = [x, y], Fw = [x + 460, y], Cr = [x + 210, y + 20], Seat = [x + 120, y - 250], Hd = [x + 380, y - 260];
  F.shadow(x + 230, G + 4, 760, 0.35);
  for (const [wx, wy] of [R, Fw]) { circle(wx, wy, 168, null, C.ink, 22); circle(wx, wy, 168, null, '#2A2E37', 12); circle(wx, wy, 150, null, '#C9D0DC', 6); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + (wx === x ? ph : ph * 1.1); line([[wx, wy], [wx + Math.cos(a) * 148, wy + Math.sin(a) * 148]], 'rgba(200,208,220,0.9)', 3); } circle(wx, wy, 14, '#8E95A3', C.ink, 4); }
  const tube = (a, b) => { line([a, b], C.ink, 26); line([a, b], C.teal, 14); };
  tube(R, Cr); tube(Cr, Seat); tube(Seat, R); tube(Seat, Hd); tube(Cr, Hd); tube(Hd, Fw);
  line([Hd, [Hd[0] - 10, Hd[1] - 70], [Hd[0] - 70, Hd[1] - 80]], C.ink, 14);
  rr(Seat[0] - 60, Seat[1] - 26, 120, 30, 14); fo('#1D1E24', 0);
  // crank + pedals
  if (hl > 0) { ctx.save(); ctx.globalAlpha = hl; ctx.setLineDash([16, 12]); circle(Cr[0], Cr[1], 70, null, C.yellow, 8); ctx.setLineDash([]); const a = ph * 2 + 0.4; K.arrow(Cr[0] + Math.cos(a - 0.5) * 70, Cr[1] + Math.sin(a - 0.5) * 70, Cr[0] + Math.cos(a) * 70, Cr[1] + Math.sin(a) * 70, 1, { color: C.yellow, w: 12 }); ctx.restore(); }
  const p1 = [Cr[0] + Math.sin(ph * 2) * 64, Cr[1] - Math.cos(ph * 2) * 64], p2 = [Cr[0] - Math.sin(ph * 2) * 64, Cr[1] + Math.cos(ph * 2) * 64];
  line([p2, Cr], C.ink, 14); circle(Cr[0], Cr[1], 34, F.metal(Cr[0] - 34, 0, Cr[0] + 34, 0, 'gold'), C.ink, 5); line([Cr, p1], C.ink, 14);
  for (const p of [p1, p2]) { rr(p[0] - 30, p[1] - 9, 60, 18, 6); fo('#2A2E37', 4); }
  return { p1, p2, seat: Seat, bar: [Hd[0] - 70, Hd[1] - 80] };
}

/** the motorbike around the (shrunk) engine. Local origin = the crank centre at (bx, by); everything else is drawn here. */
const BIKE = { A: [-470, 90], F: [330, 90], r: 190, hip: [-230, -325], peg: [-105, -45], grip: [10, -428] };
function bikeBody(bx, by, p, spin, t, o = {}) {
  if (p <= 0.001) return; const q = (a, b) => eob(seg(p, a, b));
  ctx.save(); ctx.translate(bx, by); ctx.rotate(o.tilt || 0);
  const wheel = (wx, wy, k) => { if (k <= 0.001) return; ctx.save(); ctx.translate(wx, wy); ctx.scale(k, k);
    circle(0, 0, BIKE.r, '#1E2026', C.ink, 8); circle(0, 0, BIKE.r - 34, null, '#3A3E48', 6);
    circle(0, 0, BIKE.r - 44, F.metal(-150, 0, 150, 0, 'dark'), C.ink, 5);
    for (let k2 = 0; k2 < 5; k2++) { const a = spin + k2 / 5 * TAU; ctx.save(); ctx.rotate(a); rr(-8, 20, 16, BIKE.r - 70, 6); fo('#C9D0DC', 4); ctx.restore(); }
    if (o.blur) { ctx.globalAlpha = clamp(o.blur); circle(0, 0, BIKE.r - 60, 'rgba(200,208,220,0.35)'); for (let k2 = 0; k2 < 3; k2++) { ctx.beginPath(); ctx.arc(0, 0, 60 + k2 * 30, spin, spin + 2); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 5; ctx.stroke(); } ctx.globalAlpha = 1; }
    circle(0, 0, 30, F.metal(-30, 0, 30, 0, 'steel'), C.ink, 5); ctx.restore(); };
  // rear: swingarm + wheel + fender
  const A = BIKE.A, Fa = BIKE.F;
  if (q(0.1, 0.4) > 0.01) { ctx.save(); ctx.globalAlpha = clamp(q(0.1, 0.4)); line([[-40, 30], A], C.ink, 34); line([[-40, 30], A], '#3A3E48', 22); ctx.restore(); }
  wheel(A[0], A[1], q(0.15, 0.45)); wheel(Fa[0], Fa[1], q(0.25, 0.55));
  if (o.hlWheel) { ctx.save(); ctx.globalAlpha = o.hlWheel; ctx.setLineDash([24, 16]); circle(A[0], A[1], BIKE.r + 30, null, '#E5484D', 12); ctx.restore(); }
  // frame
  const fr = q(0.3, 0.7);
  if (fr > 0.01) { ctx.save(); ctx.globalAlpha = clamp(fr * 2); const tube = (pts) => { line(pts, C.ink, 30); line(pts, '#C42A35', 18); line(pts.map(([x, y]) => [x - 3, y - 4]), '#FF7A7F', 5); };
    tube([[70, -385], [-60, -330], [-420, -300]]); tube([[70, -385], [60, 20]]); tube([[-300, -300], A]);
    line([[70, -385], Fa], C.ink, 34); line([[70, -385], Fa], '#C9D0DC', 20); line([[90, -385], [Fa[0] + 20, Fa[1]]], 'rgba(255,255,255,0.4)', 5);           // fork
    ctx.beginPath(); ctx.arc(Fa[0], Fa[1], BIKE.r + 26, -2.6, -0.9); ctx.strokeStyle = C.ink; ctx.lineWidth = 30; ctx.stroke(); ctx.strokeStyle = '#C42A35'; ctx.lineWidth = 18; ctx.stroke();
    ctx.beginPath(); ctx.arc(A[0], A[1], BIKE.r + 26, -2.3, -1.2); ctx.strokeStyle = C.ink; ctx.lineWidth = 30; ctx.stroke(); ctx.strokeStyle = '#C42A35'; ctx.lineWidth = 18; ctx.stroke();
    ctx.restore(); }
  // exhaust + muffler
  const ex = q(0.45, 0.75);
  if (ex > 0.01) { ctx.save(); ctx.globalAlpha = clamp(ex * 2); pipe([[115, -245], [120, 60], [-250, 90]], 26, 1, '#4A505C', '#8E95A3');
    rr(-660, 60, 420, 64, 30); fo(F.metal(0, 60, 0, 124, 'steel', true)); ctx.restore(); }
  // tank, seat, lamp, handlebar
  const tk = q(0.55, 0.85);
  if (tk > 0.01) { ctx.save(); ctx.translate(-10, -360); ctx.scale(tk, tk); ctx.beginPath(); ctx.moveTo(-110, 30); ctx.quadraticCurveTo(-90, -70, 20, -82); ctx.quadraticCurveTo(110, -80, 120, -20); ctx.lineTo(90, 30); ctx.closePath();
    const g = ctx.createLinearGradient(0, -82, 0, 30); g.addColorStop(0, '#FF7A7F'); g.addColorStop(0.35, '#E5484D'); g.addColorStop(1, '#9E1F28'); fo(g);
    ell(0, -50, 50, 12, 'rgba(255,255,255,0.55)', -0.1); ctx.restore(); }
  const se = q(0.62, 0.9);
  if (se > 0.01) { ctx.save(); ctx.globalAlpha = clamp(se * 2); rr(-430, -352, 320, 44, 22); fo('#23262D'); ell(-300, -340, 80, 8, 'rgba(255,255,255,0.18)');
    circle(-610, -250, 26, '#E5484D', C.ink, 5); F.addGlow(-610, -250, 70, '255,80,80', 0.5);
    line([[70, -385], [75, -445], [10, -430]], C.ink, 18); line([[70, -385], [75, -445], [10, -430]], '#8E95A3', 9);
    circle(140, -350, 38, '#FFE9A0', C.ink, 6); F.addGlow(170, -350, 160, '255,240,180', 0.6 * se);
    rr(-125, -55, 50, 18, 6); fo('#1D1E24', 0); ctx.restore(); }
  ctx.restore();
}

export function buildShots(script) {
  buildDecor();
  const CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const lines = script.lines, b = (i) => Bt(i), w = (n, i) => Wn(n, i);

  // ── key moments ──
  const BOOM0 = b(0).s + 0.04;                                         // the hook blast (silent beat)
  const DROP = w(5, 3), LID = w(7, 3), TOSS = Math.max(DROP + 0.2, Math.min(w(6, 3), LID - 0.8));                 // cylinder lands, cracker tossed in, lid on
  const BOOM6 = b(6).s + 0.05;                                         // first trapped blast pushes the piston
  const CRANK = w(8, 10), ROD = w(5, 10);
  const BOOM17 = b(17).s + 0.05, BOOM20 = b(20).s + 0.05;              // weak pop, then the squeezed big bang
  const SHRINK0 = L(28) + 0.1, SHRINK1 = L(28) + 2.1;                  // the engine shrinks into the bike frame
  const RIDE = b(29).s;                                                // the stickman jumps on, the bike launches
  const RUN0 = Le(24) + 0.05;                                          // the engine starts running by itself

  // ── piston: py before the crank exists, then the crank angle th ──
  const pyPre = (t) => {
    let py = 860;
    if (t > w(6, 5)) py = lerp(860, 700, ease(t, w(6, 5), w(6, 5) + 0.35));
    if (t > w(7, 5)) py = lerp(700, 860, ease(t, w(7, 5), w(7, 5) + 0.35));
    if (t > Le(5)) py = lerp(860, 660, ease(t, Le(5), Le(5) + 0.35));
    if (t > BOOM6) py = lerp(660, 860, eo(seg(t, BOOM6, BOOM6 + 0.14)));
    if (t > L(8) + 0.3 && t < Le(8) - 0.1) py = 860 - 180 * 0.5 * (1 - Math.cos(TAU * (t - L(8) - 0.3) / 1.15));
    return py;
  };
  const SEGS = [[L(11) + 0.2, Le(11), PI, 3 * PI], [L(13) + 0.8, L(13) + 2.6, 3 * PI, 4 * PI], [w(6, 14) - 0.1, Le(14) + 0.25, 4 * PI, 5 * PI],
    [w(4, 19), Le(19), 5 * PI, 6 * PI], [BOOM20, BOOM20 + 0.2, 6 * PI, 7 * PI, 'fast'], [w(3, 23), w(10, 23) + 0.3, 7 * PI, 8 * PI],
    [w(3, 24), w(5, 24), 8 * PI, 9 * PI], [w(5, 24), w(6, 24), 9 * PI, 10 * PI], [w(6, 24), w(7, 24), 10 * PI, 11 * PI], [w(7, 24), Le(24), 11 * PI, 12 * PI]];
  // after RUN0 the engine runs on its own: angular speed ramps up, then settles to a steady idle
  const omega = (t) => t < Bt(25).e ? lerp(2, 30, eio(seg(t, RUN0, Bt(25).s))) : t < L(26) + 1.2 ? lerp(30, 13, seg(t, Bt(25).e, L(26) + 1.2)) : t > RIDE ? 22 : 13;
  const RUN = [12 * PI]; for (let k = 1; k < Math.ceil((T.dur - RUN0) * 240) + 2; k++) RUN.push(RUN[k - 1] + omega(RUN0 + k / 240) / 240);
  const thAt = (t) => {
    if (t >= RUN0) return RUN[Math.min(RUN.length - 1, Math.floor((t - RUN0) * 240))];
    let th = PI;
    for (const [a, bb, x, y, e] of SEGS) { if (t < a) break; th = lerp(x, y, e ? eo(seg(t, a, bb)) : eio(seg(t, a, bb))); }
    if (t > BOOM17 && t < BOOM17 + 0.6) th -= 0.35 * Math.sin(PI * seg(t, BOOM17, BOOM17 + 0.6));     // the weak pop barely nudges it
    return th;
  };
  const pistonAt = (t) => (t < CRANK ? pyPre(t) : pyOf(thAt(t)));
  const phase = (th) => ((th - 8 * PI) % (4 * PI) + 4 * PI) % (4 * PI);   // 0-π intake, π-2π squeeze, 2π-3π bang, 3π-4π exhaust

  // ── camera: [t, x, y, zoom, move seconds] ──
  const base = camPath([
    [0, 600, 1210, 1.32], [BOOM0 - 0.1, 520, 1150, 1.02, 0.5], [L(1) + 0.2, 560, 1080, 1.05, 1.4], [L(2), 560, 1040, 0.98],
    [L(3), 560, 980, 1.05], [L(4), 600, 900, 1.22], [L(5), 600, 920, 1.18], [L(6), 590, 820, 1.32, 1.0], [L(7) + 0.2, 600, 900, 1.12],
    [L(8), 800, 1060, 0.84], [L(9) - 0.3, 1720, 1060, 1.1, 1.1], [L(10) - 0.1, 620, 1000, 1.02, 1.2], [L(11), 600, 1040, 1.12],
    [L(12), 380, 1040, 0.85], [L(13), 520, 890, 1.02], [L(14), 520, 760, 1.2], [L(15), 460, 900, 1.12], [L(16), 580, 720, 1.2],
    [L(17), 580, 760, 1.28], [L(19), 580, 760, 1.24], [L(20), 580, 740, 1.3, 0.8], [L(21), 620, 840, 1.15], [L(22), 720, 850, 1.08],
    [L(23), 860, 880, 1.02], [L(24), 700, 900, 0.98], [L(25), 740, 880, 1.08], [L(26), 780, 880, 1.08], [L(27), 740, 820, 1.1],
    [L(28), 580, 1060, 0.88, 2.2], [L(29), 330, 1150, 1.05, 1.2], [RIDE + 0.2, 560, 1060, 0.82, 1.2], [L(30) + 0.6, 560, 1020, 0.8, 1.5]]);
  const bikeOff = (t) => 1100 * eio(seg(t, RIDE + 0.7, L(30) + 1.4));
  const camAt = (t) => { const c = base(t); c.x += bikeOff(t); return c; };

  // ── the stickman: one character through the whole film ──
  const HH = 700;
  const hostWalk = [[0, 360], [BOOM0, 120, 0.45], [L(3), 300, 1.1], [Le(8) - 0.6, 1530, 1.0], [L(10) - 0.1, 240, 1.3], [L(12) + 0.2, 150, 0.5],
    [L(15), 130, 0.9], [L(16) + 1.5, 285, 0.8], [L(22) + 0.5, 1080, 1.6], [L(26) + 0.6, 990, 0.6], [w(5, 26) + 0.3, 1070, 0.4], [L(28) + 0.3, -30, 2.4]];
  const hostX = (t) => { let x = hostWalk[0][1], mv = false;
    for (let i = 1; i < hostWalk.length; i++) { const [a, nx, d] = hostWalk[i]; if (t < a) break; const k = seg(t, a, a + d); x = lerp(x, nx, eio(k)); if (k > 0 && k < 1) mv = true; }
    return { x, mv }; };
  const sootAt = (t) => Math.max(1 - seg(t, L(2), L(3)), t > w(8, 15) - 0.35 ? 1 - seg(t, L(16) + 1, L(17)) : 0, t > w(9, 23) ? 1 - seg(t, L(24) + 2, L(25)) : 0) * (t > BOOM0 ? 1 : 0);

  // ── callouts: [text, appear, x(t), y(t), dx, dy, until] (world anchored, screen-sized) ──
  const CALL = [
    ['HOT GAS', w(3, 1), () => 560, () => 1240, 150, -230, Le(1) + 0.5],
    ['CYLINDER', w(9, 3), () => 810, () => 640, 170, -120, Le(4)],
    ['PISTON', w(10, 5), (t) => 780, (t) => pistonAt(t) + 70, 170, 60, Le(6) + 0.3],
    ['ROD', ROD + 0.3, () => 650, (t) => pistonAt(t) + 260, 200, 40, Le(11)],
    ['CRANKSHAFT', w(11, 10), () => 760, () => 1180, 190, 110, Le(11) + 0.5],
    ['INTAKE VALVE', w(8, 14), () => 570, () => CT - 20, -200, -170, Le(15)],
    ['SPARK PLUG', w(4, 16), () => EX + 20, () => HY - 150, 190, -110, Le(16) + 0.5],
    ['EXHAUST VALVE', w(12, 23), () => 710, () => CT - 20, 210, -170, Le(23) + 1.2],
    ['COOLING FINS', w(10, 27), () => 890, () => 700, 160, -150, Le(27) + 0.3],
  ];

  const shot = {
    id: 'WORLD', at: 0, note: 'one continuous workshop: hook blast → cylinder → piston → crank → spray → valves → spark → squeeze → exhaust → 4 steps → fins → bike → ride',
    camAt, bg: background,
    draw(lt, d, t) {
      // camera shake on the big moments (world space)
      for (const [a, dur, amp] of [[BOOM0, 0.5, 30], [BOOM6, 0.45, 22], [BOOM20, 0.55, 30], [BOOM17, 0.2, 5], [DROP, 0.25, 12]]) K.shake(t, a, dur, amp);
      floor();
      const th = thAt(t), py = pistonAt(t), ph = phase(th), running = t >= w(3, 24);
      const sh = eio(seg(t, SHRINK0, SHRINK1)), s = lerp(1, 0.36, sh), off = bikeOff(t), BX = 640 + off, BY = lerp(CY, 1160, sh);

      // ── hook: the cracker on the floor ──
      if (t < BOOM0) { F.shadow(560, G + 4, 150, 0.4); cracker(560, G - 92, 1.0, { lit: true, t }); }
      const k0 = seg(t, BOOM0, BOOM0 + 1.6);
      if (t >= BOOM0 && t < Le(2) + 0.4) {
        // the blast and, on line 1, a slow replay of the hot gas pushing out in every direction
        const gas = t < L(1) ? eo(k0) : 0.75 + 0.25 * Math.sin(t * 2), fade = 1 - seg(t, L(2) + 0.6, Le(2) + 0.4);
        ctx.save(); ctx.globalAlpha = fade;
        F.addGlow(560, G - 140, 520 * gas + 80, '255,150,60', 0.9 * (t < L(1) ? 1 - k0 * 0.5 : 0.45));
        { const R = 90 + 300 * gas, cg = ctx.createRadialGradient(560, G - 140, 0, 560, G - 140, R);                                       // a FILLED cloud, not a ring
          cg.addColorStop(0, 'rgba(255,236,170,0.95)'); cg.addColorStop(0.6, 'rgba(255,170,90,0.7)'); cg.addColorStop(1, 'rgba(255,140,70,0)');
          ctx.save(); ctx.translate(560, G - 140); ctx.scale(1, 0.72); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = cg; ctx.fill(); ctx.restore();
          for (let k = 0; k < 34; k++) { const a = rnd(k + 40) * TAU + t * 0.4 * (k % 2 ? 1 : -1), r = Math.sqrt(rnd(k + 11)) * R * 0.92, rad = (26 + 34 * rnd(k + 2)) * (0.6 + gas * 0.6);
            circle(560 + Math.cos(a) * r, G - 140 + Math.sin(a) * r * 0.72, rad, ['#FFD58A', '#FFB36B', '#FFE7B0'][k % 3], 'rgba(29,30,36,0.35)', 3); } }
        const ap = t > L(1) ? eo(seg(t, w(5, 1), w(5, 1) + 0.6)) : 0, away = seg(t, L(2) + 0.2, Le(2));
        for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.3, r0 = 220 + away * 900, r1 = 420 + away * 900; arrowGlow(560 + Math.cos(a) * r0, G - 140 + Math.sin(a) * r0 * 0.7, 560 + Math.cos(a) * r1, G - 140 + Math.sin(a) * r1 * 0.7, ap, '#FF6B3D', 18); }
        ctx.restore();
        K.boom(560, G - 160, seg(t, BOOM0, BOOM0 + 0.7), { r: 360, word: 'டமால்!', size: 120 });
        K.smoke(560, G - 150, seg(t, BOOM0 + 0.1, BOOM0 + 2.2), { n: 9, r: 120, spread: 300 });
      }

      // ── the machine ──
      const tossK = seg(t, TOSS, TOSS + 0.45);
      const crackerIn = t > TOSS + 0.45 && t < BOOM6;
      const lit6 = t > L(6) && t < BOOM6;
      let fill = null;
      if (crackerIn) fill = (x0, y0, x1, y1) => {
        cracker(EX, Math.min(y1, 860) - 52, 0.5, { t, lit: lit6 });
        if (t > L(4) && t < L(5)) { const p = eo(seg(t, w(2, 4), w(2, 4) + 0.5)); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; arrowGlow(EX + Math.cos(a) * 40, 700 + Math.sin(a) * 60, EX + Math.cos(a) * 125, 700 + Math.sin(a) * 160, p * (1 - seg(t, Le(4), L(5))), '#E5484D', 14); } }
      };
      if (t >= BOOM6 && t < Le(7) + 0.5) fill = both(fire(1 - seg(t, BOOM6 + 0.3, BOOM6 + 1.3), t), fumes(seg(t, BOOM6 + 0.6, BOOM6 + 1.2) * (1 - seg(t, Le(7) - 0.5, Le(7) + 0.5)), t));
      const mIn = seg(t, w(6, 14) - 0.1, Le(14) + 0.25);
      if (t >= w(6, 14) - 0.1 && t < BOOM20) fill = mist(t < BOOM17 ? mIn : t < BOOM17 + 0.7 ? 0.7 : 1, t, seg(t, w(4, 19), Le(19)) * 0.8);
      if (t >= BOOM17 && t < BOOM17 + 0.7) fill = both(fill, fire(0.45 * (1 - seg(t, BOOM17, BOOM17 + 0.7)), t));
      if (t >= BOOM20 && !running) fill = both(fire(1 - seg(t, BOOM20 + 0.5, L(22) + 0.5), t), fumes(seg(t, BOOM20 + 0.8, L(22)) * (1 - seg(t, w(3, 23), w(10, 23) + 0.3)), t));
      let vIn = t > w(6, 14) - 0.2 && t < Le(14) + 0.4 ? Math.sin(PI * seg(t, w(6, 14) - 0.2, Le(14) + 0.4)) : 0;
      let vEx = t > w(3, 23) - 0.1 && t < w(10, 23) + 0.4 ? Math.sin(PI * seg(t, w(3, 23) - 0.1, w(10, 23) + 0.4)) : 0;
      let flash = 0;
      if (running) {
        const k = ph / PI;
        if (k < 1) { fill = mist(k, t); vIn = Math.sin(PI * k); }
        else if (k < 2) fill = mist(1, t, k - 1);
        else if (k < 3) { fill = fire(1 - (k - 2) * 0.6, t); flash = 1 - (k - 2); }
        else { fill = fumes(1 - (k - 3), t); vEx = Math.sin(PI * (k - 3)); }
      }
      const heat = t < L(26) ? 0 : seg(t, L(26), w(5, 26)) * (1 - seg(t, w(5, 27), w(8, 27) + 0.4));
      const bp = seg(t, SHRINK0 + 0.5, SHRINK1 + 0.8);
      // the engine's floor shadow: stays on the floor, grows and darkens as the engine falls into place, shrinks with it
      { const st = t < DROP - 0.35 ? 0 : seg(t, DROP - 0.35, DROP), land = eob(clamp(st)); if (st > 0 && bp <= 0.02) F.shadow(BX, G + 4, (380 + 220 * land) * s, 0.7 * land * (1 - sh)); }
      const eo2 = bp > 0.02 ? { pin: [0, 0] } : engine({
        t, py, th, s, at: [BX, BY], stand: t < DROP - 0.35 ? 0 : seg(t, DROP - 0.35, DROP), legs: 1 - sh,
        head: t < LID - 0.3 ? 0 : seg(t, LID - 0.3, LID), plate: seg(t, w(3, 5), w(3, 5) + 0.5),
        pistonGlow: (seg(t, w(3, 5), w(3, 5) + 0.3) * (1 - seg(t, w(9, 5), w(9, 5) + 0.6))) * 0.9,
        bulge: t > L(4) && t < L(5) + 0.3 ? 0.05 * eo(seg(t, w(2, 4), w(2, 4) + 0.4)) * (1 - seg(t, Le(4), L(5) + 0.3)) * (1 + 0.3 * Math.sin(t * 40)) : 0,
        cracks: t > L(4) && t < L(5) + 0.5 ? seg(t, w(6, 4), w(6, 4) + 0.3) * (1 - seg(t, Le(4), L(5) + 0.5)) : 0,
        rod: seg(t, ROD - 0.1, ROD + 0.4), crank: seg(t, CRANK - 0.1, CRANK + 0.4),
        intake: seg(t, L(14), w(3, 14)), inOn: seg(t, w(3, 14), w(5, 14)), vIn,
        exhaust: seg(t, L(23), w(2, 23)), exOn: seg(t, w(1, 23), w(2, 23) + 0.2), vEx,
        plug: seg(t, w(3, 16) - 0.2, w(5, 16) + 0.2), fins: seg(t, w(2, 27), w(4, 27) + 0.3), heat,
        sprocket: 0, hl: t > w(2, 28) && t < Le(28) + 0.5 ? (0.5 + 0.5 * Math.sin(t * 8)) * (1 - seg(t, Le(28), Le(28) + 0.5)) * seg(t, w(2, 28), w(2, 28) + 0.3) : 0,
        fill,
      });
      // spark at the plug tip
      const spark = (a, d2 = 0.25) => t > a && t < a + d2;
      const sparkOn = spark(Le(17) - 0.08) || spark(Le(20) - 0.08) || (running && ph > 2 * PI && ph < 2 * PI + 0.5);
      if (sparkOn && sh < 0.5) { K.spark(EX - 20, CT + 4, EX + 20, CT + 4, t, { r: 70 }); F.addGlow(EX, CT + 6, 140, '190,220,255', 0.9); }
      if (flash > 0 && sh < 0.9) F.addGlow(BX, lerp(700, 1000, sh) - (BY - CY) * 0, 360 * s, '255,170,60', flash * 0.6);
      if (t > BOOM6 && t < BOOM6 + 0.7) { F.addGlow(EX, 640, 520, '255,170,60', 1 - seg(t, BOOM6, BOOM6 + 0.7)); K.boom(EX, 590, seg(t, BOOM6, BOOM6 + 0.6), { r: 230, word: 'டமால்!', size: 96 }); }
      if (t > BOOM17 && t < BOOM17 + 0.8) { F.addGlow(EX, 840, 200, '255,170,60', 0.5 * (1 - seg(t, BOOM17, BOOM17 + 0.8))); chip('பொட்...', EX + 240, 800, pop(t, BOOM17 + 0.1) * (1 - seg(t, Le(18), Le(18) + 0.3)), { color: '#C9D0DC', size: 34 }); }
      if (t > BOOM20 && t < BOOM20 + 0.9) { F.addGlow(EX, 700, 820, '255,170,60', 1 - seg(t, BOOM20, BOOM20 + 0.9)); K.boom(EX, 600, seg(t, BOOM20, BOOM20 + 0.75), { r: 330, word: 'டமால்!!', size: 120 }); }
      // the piston push arrows
      if (t > b(6).e - 0.4 && t < Le(7)) arrowGlow(EX, 700, EX, 900, ease(t, b(6).e - 0.4, b(6).e), C.yellow, 30);
      if (t > b(20).e - 0.3 && t < Le(21) + 0.3) { arrowGlow(EX - 60, 700, EX - 60, 960, ease(t, b(20).e - 0.3, b(20).e), C.yellow, 30); arrowGlow(EX + 60, 700, EX + 60, 960, ease(t, b(20).e - 0.2, b(20).e + 0.1), C.yellow, 30); chip('பவர் x10', EX, 600, pop(t, L(21)), { color: C.yellow, size: 44 }); }
      // L4: pressure / no way out: shaking
      // L8-L10: the bicycle for the pedal demo (ridden on line 9, see drawHost)
      if (t > L(8) && t < L(11) + 1 && !(t >= L(9) + 0.25 && t < Le(9) + 0.2)) bicycle(1480, 1270, 0, t, 0);
      // L8: a wheel that will not turn (yet)
      { const a = seg(t, L(8) + 0.4, L(8) + 0.9) * (1 - seg(t, L(10) + 0.5, L(10) + 1.2)); if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; ctx.translate(1100, 1265); circle(0, 0, 170, '#1E2026', C.ink, 8); circle(0, 0, 130, F.metal(-130, 0, 130, 0, 'dark'), C.ink, 5); for (let k = 0; k < 5; k++) { ctx.save(); ctx.rotate(k / 5 * TAU); rr(-7, 20, 14, 100, 5); fo('#C9D0DC', 3); ctx.restore(); } circle(0, 0, 24, '#8E95A3', C.ink, 5); F.shadow(0, 175, 300, 0.35); ctx.restore();
        chip('?', 1100, 1030, pop(t, w(7, 8)) * a, { color: C.yellow, size: 64 }); } }
      // L11: the crank pin traces a circle
      if (t > L(11) && t < Le(11) + 0.6 && sh < 0.1) { const a = 1 - seg(t, Le(11), Le(11) + 0.6); ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([18, 14]); circle(EX, CY, CR, null, C.yellow, 7); ctx.setLineDash([]); circle(eo2.pin[0], eo2.pin[1], 16, C.yellow, C.ink, 4); ctx.restore(); }
      // L13-14: the petrol + air spray cloud, sucked into the intake
      { const sp = seg(t, w(3, 13), w(3, 13) + 1.2), suck = seg(t, w(6, 14) - 0.1, Le(14) + 0.1);
        if (sp > 0 && suck < 1) { const cx = lerp(360, IN_MOUTH[0], eio(suck)), cy = lerp(960, IN_MOUTH[1] + 20, eio(suck)), sc = 1 - suck * 0.85;
          for (let i = 0; i < 40 * sp; i++) { const a = rnd(i) * TAU, r = Math.sqrt(rnd(i + 9)) * 110 * sc; circle(cx + Math.cos(a + t * 0.6) * r, cy + Math.sin(a + t * 0.6) * r * 0.7, i % 3 ? 9 : 12, i % 3 ? '#CDEBFF' : '#FFD23F', C.ink, 2.5); }
          if (t < L(14)) { chip('பெட்ரோல்', 330, 560, pop(t, w(3, 13)) * (1 - seg(t, L(14), L(14) + 0.3)), { color: C.yellow, size: 34 }); chip('காத்து', 580, 560, pop(t, w(4, 13)) * (1 - seg(t, L(14), L(14) + 0.3)), { color: '#CDEBFF', size: 34 }); } }
        if (suck > 0 && suck < 1) for (let n = 0; n < 12; n++) { const u = ((t * 1.4 + n / 12) % 1); const pts = [[IN_MOUTH[0], IN_MOUTH[1]], [330, 560], [360, HY + 50], [445, HY + 50], [EX - 70, CT]]; const seg2 = Math.min(3, Math.floor(u * 4)), f = u * 4 - seg2; circle(lerp(pts[seg2][0], pts[seg2 + 1][0], f), lerp(pts[seg2][1], pts[seg2 + 1][1], f), n % 3 ? 8 : 11, n % 3 ? '#CDEBFF' : '#FFD23F', C.ink, 2.5); } }
      // L16: the plug's little lightning chip
      { const k = pop(t, w(11, 16)) * (1 - seg(t, Le(16), Le(16) + 0.3)); if (k > 0.01) { F.addGlow(EX + 170, HY - 230, 120, '190,220,255', 0.8 * k); K.icon('bolt', EX + 170, HY - 230, 0.55 * k); } }
      // L23 + running: smoke out of the exhaust pipe (into the stickman's face on line 23)
      { const outK = t > w(3, 23) && t < Le(23) + 0.8 ? 1 : running && sh < 0.5 && ph > 3 * PI ? 0.6 : 0;
        if (outK > 0) for (let n = 0; n < 7; n++) { const u = ((t * 0.9 + n / 7) % 1); ctx.save(); ctx.globalAlpha = (1 - u) * outK; circle(lerp(EX_END[0], t < L(24) ? 1070 : 1150, u), lerp(EX_END[1] + 20, t < L(24) ? 850 : 1000, u) , 26 + 46 * u, '#9A97A3', 'rgba(29,30,36,0.5)', 3); ctx.restore(); } }
      // L24: the four steps
      if (t > L(24) - 0.2 && t < Le(25)) { const tags = [['1 இழு', 3], ['2 அமுக்கு', 5], ['3 வெடி', 6], ['4 தள்ளு', 7]], a = 1 - seg(t, Bt(25).s, Bt(25).s + 0.4);
        tags.forEach(([txt, wi], k) => { const on = t < RUN0 + 0.01 ? (t >= w(wi, 24) && (k === 3 || t < w(tags[k + 1][1], 24))) : Math.floor(ph / PI) === k;
          chip(txt, 370, 620 + k * 120, pop(t, L(24) + 0.1 * k) * a, { on, color: [C.blue, C.purple, C.orange, C.grey][k], fg: '#fff', size: 44 }); }); }
      // L27: cooling air streaks
      if (t > w(5, 27) && t < Le(27) + 0.5) { const a = 1 - seg(t, Le(27), Le(27) + 0.5); ctx.save(); ctx.globalAlpha = a * 0.85; for (let n = 0; n < 9; n++) { const u = ((t * 1.3 + n / 9) % 1), y = CT + 40 + n * 52; line([[lerp(-80, 1300, u) - 140, y], [lerp(-80, 1300, u), y]], '#BFE6FF', 8); } ctx.restore(); }

      // ── the bike, built around the shrunk engine ──
      const spin = Math.max(0, t - RIDE) * 18 + off / BIKE.r, tilt = 0;
      if (bp > 0) {
        F.shadow(BX - 60, G + 6, 1300 * bp, 0.45);
        bikeBody(BX, BY, bp, spin, t, { tilt, blur: seg(t, RIDE, RIDE + 0.5) * (1 - seg(t, L(30) + 1.2, L(30) + 2)), hlWheel: t > w(5, 28) && t < Le(28) + 0.5 ? (0.5 + 0.5 * Math.sin(t * 8)) * seg(t, w(5, 28), w(5, 28) + 0.3) * (1 - seg(t, Le(28), Le(28) + 0.5)) : 0 });
        // the engine sits inside the bike: redraw it on top of the frame, small
        engine({ t, py, th, s, at: [BX, BY], stand: 1, legs: 0, head: 1, plate: 1, rod: 1, crank: 1, intake: 1, inOn: 1, exhaust: 1, exOn: 1, plug: 1, fins: 1, vIn, vEx, fill, sprocket: seg(t, w(1, 29), w(1, 29) + 0.5),
          hl: t > w(2, 28) && t < Le(28) + 0.5 ? (0.5 + 0.5 * Math.sin(t * 8)) * (1 - seg(t, Le(28), Le(28) + 0.5)) * seg(t, w(2, 28), w(2, 28) + 0.3) : 0 });
        // the dotted "how do we reach the wheel?" line, then the chain
        if (t > w(5, 28) && t < w(4, 29)) { ctx.save(); ctx.globalAlpha = seg(t, w(5, 28), w(5, 28) + 0.4) * (1 - seg(t, w(3, 29), w(4, 29))); ctx.setLineDash([20, 16]); line([[BX, BY], [BX + BIKE.A[0], BY + BIKE.A[1]]], '#E5484D', 10); ctx.restore(); chip('?', BX - 230, BY - 40, pop(t, w(6, 28)) * (1 - seg(t, w(3, 29), w(4, 29))), { color: C.yellow, size: 60 }); }
        const cp = eo(seg(t, w(3, 29), w(5, 29)));
        if (cp > 0) { ctx.save(); ctx.translate(BX, BY); ctx.rotate(tilt); const a = [0, 0], bb = BIKE.A, ra = 26, rb = 62;
          ctx.save(); ctx.translate(bb[0], bb[1]); ctx.rotate(spin); ctx.beginPath(); for (let k = 0; k < 36; k++) { const an = k / 36 * TAU, r2 = k % 2 ? rb : rb * 1.12; ctx.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); } ctx.closePath(); fo(F.metal(-rb, 0, rb, 0, 'gold'), 5); ctx.restore();
          const loop = [[a[0], a[1] - ra], [bb[0], bb[1] - rb], [bb[0] - rb, bb[1]], [bb[0], bb[1] + rb], [a[0], a[1] + ra], [a[0] + ra, a[1]], [a[0], a[1] - ra]];
          const segs = []; for (let k = 0; k < loop.length - 1; k++) segs.push([loop[k], loop[k + 1], Math.hypot(loop[k + 1][0] - loop[k][0], loop[k + 1][1] - loop[k][1])]); const tot = segs.reduce((q, x) => q + x[2], 0);
          const at = (u) => { let r = ((u % tot) + tot) % tot; for (const [p, q, l] of segs) { if (r <= l) return [lerp(p[0], q[0], r / l), lerp(p[1], q[1], r / l)]; r -= l; } return loop[0]; };
          const pts = []; for (let k = 0; k <= 90 * cp; k++) pts.push(at(k / 90 * tot)); line(pts, C.ink, 14); line(pts, '#5B606B', 7);
          const mv = Math.max(0, t - RIDE) * 700 + (t > w(5, 29) ? (t - w(5, 29)) * 60 : 0);
          for (let k = 0; k < 40 * cp; k++) { const [x, y] = at(k / 40 * tot + mv); circle(x, y, 5, '#C9D0DC', C.ink, 2); }
          ctx.restore(); }
        callout('CHAIN', BX - 240, BY + 40, seg(t, w(3, 29), w(3, 29) + 0.6), { dx: -80, dy: 190, a: 1 - seg(t, RIDE + 0.5, RIDE + 1), color: C.yellow });
        // launch: burnout smoke from the back wheel, speed lines
        if (t > RIDE && t < RIDE + 1.4) K.smoke(BX + BIKE.A[0] - 80, G - 60, seg(t, RIDE, RIDE + 1.4), { n: 8, r: 110, spread: 260 });
        if (t > RIDE + 0.7 && t < L(30) + 1.3) K.speedLines(BX - 700, BY - 200, 1, 1, { n: 6, len: 360, gap: 70, color: 'rgba(255,255,255,0.7)' });
        // exhaust puffs while it runs
        for (let n = 0; n < 4; n++) { const u = ((t * 1.2 + n / 4) % 1); ctx.save(); ctx.globalAlpha = (1 - u) * 0.6 * bp; circle(BX - 680 - u * 200, BY + 90 - u * 60, 20 + 40 * u, '#B5B2BC'); ctx.restore(); }
      }

      // ── the stickman ──
      drawHost(t, { py, BX, BY, sh, tilt, tossK });

      // ── callouts (world anchored) ──
      for (const [txt, a, fx, fy, dx, dy, until] of CALL) { if (t < a || t > until + 0.4) continue; callout(txt, fx(t), fy(t), seg(t, a, a + 0.7), { dx, dy, a: 1 - seg(t, until, until + 0.4) }); }
    },
    ui(lt, d, t) {
      // the subscribe button at the very end
      const a = L(31), tap = Wn(5, 31);
      const sc = pop(t, a + 0.1, 0.4) * 1.25;
      if (sc > 0.001) { K.subscribeBtn(540, 1540, sc, t > tap ? seg(t, tap, tap + 0.6) : 0, t > tap + 0.4 ? seg(t, tap + 0.4, tap + 1.2) : 0, { label: script.subscribeLabel, done: script.subscribedLabel });
        if (t > tap - 0.35 && t < tap + 0.5) { const p = seg(t, tap - 0.35, tap), fx = lerp(760, 600, eo(p)), fy = lerp(1720, 1585, eo(p)); circle(fx, fy, 34, 'rgba(255,255,255,0.9)', C.ink, 5); } K.tap(560, 1550, seg(t, tap, tap + 0.5)); }
    },
  };

  // the host's contact shadow: under his feet on the floor, smaller and lighter while he is in the air
  function hostShadow(o) { const up = Math.max(0, o.jump || 0) + Math.max(0, G - o.y); F.shadow(o.x, G + 6, 300 * (1 - clamp(up / 500) * 0.55), 0.62 * (1 - clamp(up / 500) * 0.6)); }
  function drawHost(t, s) {
    const { x: hx0, mv } = hostX(t); let o = { x: hx0, y: G, h: HH, t, talk: 0, dir: 0, pose: 'idle', mood: 'happy', soot: sootAt(t) };
    if (mv) { o.walk = t * 13; o.pose = 'run'; o.dir = Math.sign(hostX(t + 0.05).x - hx0) || 1; o.mood = 'happy'; }
    // the hook: lights the cracker with a long incense stick, leaning away
    if (t < BOOM0) { o = { ...o, dir: 1, pose: 'point', mood: t > BOOM0 - 1.2 ? 'scared' : 'happy', lean: -0.18, hold: (x, y) => { line([[x, y], [566, G - 276]], '#7A4A2A', 7); F.addGlow(566, G - 276, 40, '255,150,60', 0.9); } }; }
    else if (t < L(1) + 1.2) { const k = seg(t, BOOM0, BOOM0 + 0.5); o = { ...o, pose: 'scared', mood: t > BOOM0 + 0.6 ? 'dizzy' : 'scared', rot: -0.3 * Math.sin(PI * k), jump: 90 * Math.sin(PI * k) }; o.dizzy = t > BOOM0 + 0.6; }
    else if (t < L(2)) { o.pose = 'point'; o.dir = 1; o.mood = 'wow'; }
    else if (t < L(3)) { o.pose = 'shrug'; o.mood = 'sad'; }
    else if (t < L(4)) {                                                                                     // brings a new cracker, tosses it in
      if (t < TOSS) { o.pose = 'carry'; o.holdL = (x, y) => cracker(x + 20, y - 30, 0.45, { t }); }
      else o.pose = t < TOSS + 0.3 ? 'point' : 'thumbs';
      if (t >= TOSS && s.tossK < 1) cracker(lerp(o.x + 40, EX, eo(s.tossK)), lerp(G - 420, 808, s.tossK) - Math.sin(PI * s.tossK) * 300, 0.45, { rot: s.tossK * 6, t });
      if (!mv) o.dir = 1;
    }
    else if (t < L(5)) { o.pose = 'ears'; o.mood = 'scared'; o.squash = 0.9; o.sweat = t > w(6, 4); }
    else if (t < L(6)) { o.pose = t > w(10, 5) ? 'thumbs' : 'point'; o.dir = 1; }
    else if (t < L(7)) { const k = seg(t, BOOM6, BOOM6 + 0.5); o.pose = t < BOOM6 ? 'ears' : 'scared'; o.mood = 'scared'; o.jump = 150 * Math.sin(PI * k); o.squash = 1 + 0.15 * Math.sin(PI * k); }
    else if (t < L(8)) { o.pose = 'cheer'; o.mood = 'laugh'; }
    else if (t < Le(8) - 0.3) { o.pose = 'think'; o.mood = 'think'; o.dir = 1; }
    else if (t >= L(9) + 0.25 && t < Le(9) + 0.2) {                                                         // pedals the bicycle
      const bk = bicycle(1480, 1270, (t - L(9)) * 2.2, t, seg(t, w(6, 9), w(6, 9) + 0.4));
      const knee = Math.sin((t - L(9)) * 4.4) > 0;
      K.host({ x: bk.seat[0] - 20, y: bk.seat[1] + 10, h: HH, t, sit: true, dir: 1, feet: [bk.p2, bk.p1], hands: [bk.bar, bk.bar], lean: 0.3, mood: 'laugh', pose: 'idle' });
      if (t > w(2, 9) && t < w(5, 9) + 0.5) arrowGlow(bk.seat[0] + 120, bk.seat[1] + 40, bk.seat[0] + 120, bk.seat[1] + 190, ease(t, w(2, 9), w(2, 9) + 0.4), '#FF6B3D', 18);
      callout('PEDAL', 1690, 1290, seg(t, w(6, 9), w(6, 9) + 0.6), { dx: 120, dy: 150, color: C.yellow });
      return;
    }
    else if (t < L(12)) { if (!mv) { o.pose = t > w(11, 10) ? 'thumbs' : 'point'; o.dir = 1; } }
    else if (t < L(13)) {                                                                                     // stuffs cracker after cracker; the pile topples on him
      const n = Math.floor(seg(t, L(12) + 0.3, w(10, 12)) * 15), fall = seg(t, w(11, 12) - 0.2, w(11, 12) + 0.5);
      const spots = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 5 - r; k++) spots.push([-120 + (k - (4 - r) / 2) * 62, G - 50 - r * 86]);
      for (let i = 0; i < n; i++) { const [x, y] = spots[i], f = eo(clamp(fall * 1.4 - i * 0.02)); cracker(lerp(x, 120 + rnd(i) * 140, f), lerp(y, G - 50 - rnd(i + 3) * 60, f), 0.38, { rot: (rnd(i + 5) - 0.5) * 0.25 + f * (1.2 + rnd(i) * 2), t }); }
      o.x = 150 + Math.sin((t - L(12)) * 7) * 40 * (fall > 0 ? 0 : 1); o.dir = Math.cos((t - L(12)) * 7) > 0 ? 1 : -1;
      if (fall <= 0) { o.pose = 'carry'; o.mood = 'wow'; o.holdL = (x, y) => cracker(x + 20, y - 30, 0.38, { t }); o.walk = t * 16; o.sweat = t > L(12) + 2; }
      else { o.pose = 'scared'; o.mood = 'dizzy'; o.rot = -0.5 * eo(fall); o.squash = 1 - 0.15 * eo(fall); o.dizzy = fall >= 1; }
    }
    else if (t < L(14)) {                                                                                     // crackers poof; he sprays petrol + air
      if (t < w(1, 13) + 0.6) { for (let i = 0; i < 15; i++) { const p = seg(t, L(13) + i * 0.03, L(13) + 0.6 + i * 0.03); if (p < 1) cracker(120 + rnd(i) * 140, G - 50 - rnd(i + 3) * 60, 0.38 * (1 - p), { rot: 1.2 + rnd(i) * 2, t }); }
        K.smoke(170, G - 80, seg(t, L(13), w(1, 13) + 0.8), { n: 8, r: 80, spread: 220 }); o.pose = 'idle'; o.mood = 'wow'; o.rot = -0.5 * (1 - seg(t, L(13), L(13) + 0.6)); }
      else { o.pose = 'point'; o.dir = 1; o.mood = 'happy'; o.hold = (x, y) => { rr(x - 10, y - 50, 40, 70, 10); fo('#3D8BFD', 5); rr(x + 2, y - 74, 18, 26, 4); fo('#1D1E24', 0); if (t < w(3, 13) + 1.3 && t > w(3, 13)) for (let n = 0; n < 8; n++) { const u = ((t * 3 + n / 8) % 1); circle(lerp(x + 20, 360, u), lerp(y - 70, 960, u) + Math.sin(n) * 30 * u, 6 + 6 * u, n % 2 ? '#FFD23F' : '#CDEBFF', C.ink, 2); } }; }
    }
    else if (t < L(15)) { o.pose = 'pointUp'; o.dir = 1; o.mood = 'wow'; }
    else if (t < L(16) + 1.5) {                                                                               // tries a matchstick in the intake: FWOOMP
      const pk = w(8, 15) - 0.35, k = seg(t, pk, pk + 0.6);
      if (t < pk + 0.05) { o.dir = 1; o.mood = 'think'; o.hands = [null, [IN_MOUTH[0] - 4, IN_MOUTH[1] + 70 - 30 * seg(t, w(6, 15), pk)]];
        o.hold = (x, y) => { line([[x, y], [x + 10, y - 60]], '#E9D3A6', 7); circle(x + 10, y - 64, 8, '#E5484D', C.ink, 3); if (t > w(6, 15)) { F.addGlow(x + 10, y - 74, 50, '255,170,60', 0.9); K.icon('fire', x + 10, y - 82, 0.18, { t }); } }; }
      else { o.pose = 'scared'; o.mood = t > pk + 0.8 ? 'dizzy' : 'scared'; o.rot = -0.35 * Math.sin(PI * clamp(k)); o.jump = 70 * Math.sin(PI * clamp(k)); o.dizzy = t > pk + 0.8; }
      if (t > pk && t < pk + 0.9) { K.boom(IN_MOUTH[0], IN_MOUTH[1] + 40, seg(t, pk, pk + 0.7), { r: 140, word: 'புஸ்!', size: 70 }); F.addGlow(IN_MOUTH[0], IN_MOUTH[1] + 60, 200, '255,150,60', 1 - k); }
    }
    else if (t < L(17)) { o.pose = t > w(5, 16) ? 'pointUp' : 'idle'; o.dir = 1; o.mood = 'happy'; }
    else if (t < L(18) + 0.2) { o.pose = 'ears'; o.mood = 'scared'; o.squash = 0.92; }
    else if (t < L(19)) { o.pose = 'shrug'; o.mood = 'sad'; }
    else if (t < L(20)) { o.pose = 'present'; o.mood = 'happy'; o.dir = 1; }
    else if (t < L(21)) { const k = seg(t, BOOM20, BOOM20 + 0.55); o.pose = t < BOOM20 ? 'ears' : 'scared'; o.mood = 'scared'; o.jump = 190 * Math.sin(PI * k); o.rot = -0.25 * Math.sin(PI * k); }
    else if (t < L(22)) { o.pose = 'cheer'; o.mood = 'laugh'; }
    else if (t < L(23)) { if (!mv) { o.pose = 'think'; o.mood = 'think'; o.dir = -1; } }
    else if (t < L(24)) { const hit = t > w(9, 23); o.dir = -1; o.pose = hit ? 'facepalm' : 'think'; o.mood = hit ? (t > w(9, 23) + 0.8 ? 'dizzy' : 'scared') : 'think'; if (hit) { o.rot = 0.06 * Math.sin(t * 14) * (1 - seg(t, w(9, 23) + 0.8, w(9, 23) + 1.6)); o.dizzy = t > w(9, 23) + 0.8; } }
    else if (t < L(26)) { o.dir = -1; o.pose = t > b(25).s ? 'cheer' : 'think'; o.mood = t > b(25).s ? 'laugh' : 'wow'; }
    else if (t < L(27)) {                                                                                     // touches the hot engine: OUCH
      const tc = w(4, 26); o.dir = -1;
      if (!mv && t < tc) { o.hands = [[815, 800], null]; o.mood = 'happy'; }
      else if (t >= tc) { const k = seg(t, tc, tc + 0.5); o.jump = 110 * Math.sin(PI * k); o.pose = 'think'; o.mood = t < tc + 0.6 ? 'scared' : 'sad'; o.sweat = true;
        if (t < tc + 0.6) chip('ஆ!', o.x - 60, G - HH - 80, pop(t, tc), { color: '#E5484D', fg: '#fff', size: 46 }); }
    }
    else if (t < L(28) + 0.3) { o.dir = -1; o.pose = 'point'; o.mirror = true; o.mood = 'happy'; }
    else if (t < RIDE) { if (!mv) { o.dir = 1; o.pose = t > w(5, 28) ? 'point' : 'think'; o.mood = 'think'; } }
    else {                                                                                                    // jumps on and rides
      const j = seg(t, RIDE, RIDE + 0.5), sx = s.BX + BIKE.hip[0], sy = s.BY + BIKE.hip[1];
      if (j < 1) { const px = lerp(-30, sx, eio(j)), py = lerp(G, sy + 331, eio(j)) - Math.sin(PI * j) * 130; hostShadow({ x: px, y: py }); K.host({ ...o, x: px, y: py, pose: 'cheer', mood: 'laugh', dir: 1, walk: undefined, rot: 0 }); return; }
      ctx.save(); ctx.translate(s.BX, s.BY); ctx.rotate(s.tilt); ctx.translate(-s.BX, -s.BY);
      const wave = t > w(5, 30) && t < Le(31);
      K.host({ x: sx, y: sy, h: HH, t, sit: true, dir: 1, feet: [[s.BX + BIKE.peg[0], s.BY + BIKE.peg[1]], [s.BX + BIKE.peg[0] + 10, s.BY + BIKE.peg[1]]],
        hands: [[s.BX + BIKE.grip[0] - 6, s.BY + BIKE.grip[1]], wave ? null : [s.BX + BIKE.grip[0] + 4, s.BY + BIKE.grip[1] - 4]], pose: wave ? 'wave' : 'idle', lean: 0.42, mood: 'laugh', soot: 0 });
      ctx.restore(); return;
    }
    hostShadow(o); K.host(o);
  }

  // ── sound: layered, realistic effects (tools/sfx.py); the big ones sit in the silent beats ──
  // hook: the fuse hisses, BOOM, debris, he is blown back
  cue(0.05, 'fuse', { dur: BOOM0 - 0.05, gain: 0.9 }); cue(BOOM0, 'boom', { gain: 1.0 }); cue(BOOM0 + 0.45, 'thump', { gain: 0.6 }); cue(BOOM0 + 0.6, 'boing', { gain: 0.4 });
  cue(w(5, 1) - 0.1, 'gasrush', { dur: 1.4, gain: 0.8 }); cue(L(2) + 0.2, 'whoosh', { dur: 0.7, gain: 0.7 });
  // the cylinder drops in, the cracker goes in, the lid goes on
  cue(DROP - 0.35, 'whoosh', { dur: 0.4, gain: 0.6 }); cue(DROP, 'clank', { gain: 1.0 }); cue(TOSS, 'whoosh', { dur: 0.35, gain: 0.45 }); cue(TOSS + 0.45, 'clink', { gain: 0.8 });
  cue(LID - 0.05, 'clank', { gain: 0.85 }); cue(w(9, 3), 'pop', { gain: 0.7 });
  // trapped: the metal groans
  cue(w(2, 4), 'heartbeat', { gain: 0.5 }); cue(w(2, 4) + 0.2, 'creak', { dur: 1.2, gain: 0.8 }); cue(w(6, 4), 'clink', { gain: 0.6 });
  // the piston slides in and bobs
  cue(w(3, 5) - 0.1, 'metalslide', { dur: 0.6, gain: 0.9 }); cue(w(6, 5), 'clunk'); cue(w(7, 5), 'clunk'); cue(w(10, 5), 'pop', { gain: 0.7 });
  cue(L(6), 'fuse', { dur: BOOM6 - L(6), gain: 0.8 }); cue(BOOM6, 'boom', { gain: 0.85 }); cue(BOOM6 + 0.13, 'clank', { gain: 0.9 }); cue(b(6).e - 0.4, 'gasrush', { dur: 0.8, gain: 0.5 });
  for (let k = 0; k < 3; k++) { cue(L(8) + 0.35 + k * 1.15, 'clunk', { gain: 0.7 }); cue(L(8) + 0.9 + k * 1.15, 'clunk', { gain: 0.5 }); }
  // the bicycle: freewheel ticking while he pedals
  cue(L(9) - 0.3, 'whoosh', { dur: 0.7, gain: 0.6 }); cue(L(9) + 0.3, 'ratchet', { dur: Le(9) - L(9) - 0.3, gain: 0.55 }); cue(w(6, 9), 'pop', { gain: 0.6 });
  cue(L(10) - 0.1, 'whoosh', { dur: 0.8, gain: 0.6 });
  // rod + crankshaft
  cue(ROD, 'clink', { gain: 0.9 }); cue(CRANK - 0.05, 'clank', { gain: 0.8 }); cue(w(11, 10), 'pop', { gain: 0.6 });
  cue(L(11) + 0.2, 'metalslide', { dur: Le(11) - L(11) - 0.2, gain: 0.45 }); cue(L(11) + 0.2 + (Le(11) - L(11)) * 0.5, 'clunk', { gain: 0.5 });
  // the cracker pile, then it topples on him
  for (let k = 0; k < 8; k++) cue(L(12) + 0.4 + k * ((w(10, 12) - L(12) - 0.4) / 8), 'thump', { gain: 0.45 });
  for (let k = 0; k < 6; k++) cue(w(11, 12) - 0.1 + k * 0.07, 'thump', { gain: 0.9 - k * 0.1 }); cue(w(11, 12) + 0.45, 'boing', { gain: 0.5 });
  // crackers poof away; the petrol + air spray
  cue(L(13) + 0.02, 'poof', { gain: 0.9 }); cue(w(3, 13) - 0.05, 'spray', { dur: 1.3, gain: 0.9 });
  // intake pipe + valve, the mist gets sucked in
  cue(L(14), 'metalslide', { dur: 0.5, gain: 0.7 }); cue(w(3, 14), 'clank', { gain: 0.6 }); cue(w(5, 14), 'tick', { gain: 1.0 });
  cue(w(6, 14) - 0.1, 'gasrush', { dur: 1.0, gain: 0.6 }); cue(w(8, 14), 'pop', { gain: 0.6 });
  // the matchstick: strike, FWOOMP, cough
  cue(w(6, 15) - 0.05, 'strike', { gain: 0.9 }); cue(w(8, 15) - 0.35, 'fwoomp', { gain: 1.0 }); cue(w(8, 15) + 0.35, 'cough', { gain: 0.8 });
  // the spark plug screws in and sparks
  cue(w(3, 16) - 0.2, 'whoosh', { dur: 0.4, gain: 0.5 }); cue(w(4, 16), 'ratchet', { dur: 0.55, gain: 0.8 }); cue(w(11, 16), 'zap', { gain: 0.9 });
  cue(Le(17) - 0.08, 'zap'); cue(BOOM17, 'smallboom', { gain: 1.0 }); cue(L(18) + 0.3, 'boing', { gain: 0.3 });
  // squeeze first, then the big bang
  cue(w(4, 19), 'metalslide', { dur: Le(19) - w(4, 19), gain: 0.6 }); cue(Le(19) - 0.05, 'clunk', { gain: 0.6 });
  cue(Le(20) - 0.08, 'zap'); cue(BOOM20, 'boom', { gain: 1.0 }); cue(BOOM20 + 0.12, 'clank', { gain: 0.9 }); cue(L(21), 'sparkle', { dur: 0.9, gain: 0.6 });
  cue(L(22) + 0.5, 'metalslide', { dur: 1.2, gain: 0.35 }); cue(w(4, 22), 'cough', { gain: 0.5 });
  // exhaust pipe + valve; smoke in his face
  cue(w(1, 23), 'clank', { gain: 0.6 }); cue(w(2, 23), 'tick', { gain: 1.0 }); cue(w(3, 23), 'gasrush', { dur: 1.4, gain: 0.8 }); cue(w(9, 23), 'cough', { gain: 1.0 }); cue(w(12, 23), 'pop', { gain: 0.6 });
  // the four steps, each with its own sound
  cue(w(3, 24), 'gasrush', { dur: 0.6, gain: 0.6 }); cue(w(3, 24), 'tick', { gain: 0.8 }); cue(w(5, 24), 'metalslide', { dur: 0.45, gain: 0.6 });
  cue(w(6, 24) - 0.05, 'zap', { gain: 0.7 }); cue(w(6, 24), 'smallboom', { gain: 1.0 }); cue(w(7, 24), 'tick', { gain: 0.8 }); cue(w(7, 24) + 0.05, 'whoosh', { dur: 0.5, gain: 0.6 });
  // it runs on its own: revs up through the beat, then idles under the narration
  cue(RUN0, 'engine', { dur: Bt(25).e - RUN0 + 0.3, gain: 1.0, r0: 0.3, r1: 0.045 });
  cue(Bt(25).e, 'engine', { dur: RIDE - Bt(25).e, gain: 0.32, r0: 0.075, r1: 0.075 });
  // too hot: touch, steam, metal ticking
  cue(w(4, 26), 'steam', { dur: 1.0, gain: 0.9 }); cue(w(4, 26) + 0.05, 'boing', { gain: 0.5 }); cue(L(26) + 0.3, 'pings', { dur: 2.5, gain: 0.8 });
  // the fins slide on, cooling air blows through
  cue(w(2, 27), 'metalslide', { dur: 0.6, gain: 0.8 }); for (let k = 0; k < 4; k++) cue(w(2, 27) + 0.4 + k * 0.09, 'clink', { gain: 0.45 }); cue(w(5, 27), 'wind', { dur: Le(27) - w(5, 27) + 0.5, gain: 0.8 }); cue(w(10, 27), 'pop', { gain: 0.6 });
  // the engine shrinks into the bike, the bike builds around it
  cue(SHRINK0, 'whoosh', { dur: 0.9, gain: 0.7 }); for (let k = 0; k < 5; k++) cue(SHRINK0 + 0.7 + k * 0.32, k % 2 ? 'clink' : 'clank', { gain: 0.5 }); cue(w(5, 28), 'clunk', { gain: 0.6 });
  // sprocket + chain
  cue(w(1, 29), 'clink', { gain: 0.7 }); cue(w(3, 29), 'chain', { dur: 1.2, gain: 0.9 });
  // the ride: he jumps on, the engine revs, it launches
  cue(RIDE, 'thump', { gain: 0.6 }); cue(RIDE + 0.05, 'engine', { dur: T.dur - RIDE - 0.1, gain: 0.85, r0: 0.09, r1: 0.05 }); cue(RIDE + 0.7, 'whoosh', { dur: 0.8, gain: 0.8 });
  cue(RIDE + 0.1, 'chain', { dur: 1.6, gain: 0.5 });
  cue(w(5, 30), 'sparkle', { dur: 1.0, gain: 0.7 }); cue(w(5, 30) + 0.1, 'ding', { gain: 0.6 });
  cue(L(31) + 0.1, 'pop', { gain: 0.8 }); cue(Wn(5, 31), 'click', { gain: 0.9 }); cue(Wn(5, 31) + 0.45, 'ding', { gain: 0.7 });

  // the step list (capture.mjs check prints it)
  const steps = script.lines.map((ln, i) => ({ id: `L${String(i).padStart(2, '0')}`, at: L(i), note: (ln.pill ? `[${ln.pill[0]}] ${ln.pill[1]} · ` : '') + (ln.beat ? `beat ${ln.beat}s · ` : '') + ln.text.slice(0, 40) }));
  return { shots: [shot], cues: CUES, steps };
}
