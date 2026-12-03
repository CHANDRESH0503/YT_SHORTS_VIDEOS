// THE HOST: the channel's fixed character. Same look in every video: glossy white round head with an ink outline,
// teal cap, orange tunic with the channel logo badge (How is this தமிழ் "?" logo) on the chest, long thin stick arms
// and legs. Talks with a lip-synced mouth. Change the look ONLY here (HOST) so every video stays on-model.
import { ctx, C, TAU, lerp, clamp, circle, ell, line, rr, fo, BRAND } from './lib.js';

let CUR = null;
export const HOST = {
  hat: 'cap',                                 // cap | beanie | tophat | bow | hair | none  (extras use other hats)
  badgeOn: true,
  name: '',                                   // optional: the host's name (said in the greeting if set in script.json)
  cap: C.teal, capDark: C.tealDark, button: C.yellow,
  body: C.orange, bodyDark: C.orangeDark, badge: C.yellow,
  head: C.head, headShade: C.headShade,
};

const rad = (d) => (d * Math.PI) / 180;
// arm angles are ABSOLUTE degrees: 0 = straight down, 90 = straight out to that side, 180 = straight up,
// negative = across the body (inward). [upper arm, forearm]
export const POSES = {
  idle: (t) => ({ L: [8 + Math.sin(t * 2) * 2, 4], R: [8 + Math.sin(t * 2 + 1) * 2, 4] }),
  wave: (t) => ({ L: [8, 4], R: [130, 160 + Math.sin(t * 10) * 24] }),
  point: () => ({ L: [8, 4], R: [88, 92] }),               // points to screen-right (use dir to flip)
  pointUp: () => ({ L: [8, 4], R: [150, 172] }),
  present: (t) => ({ L: [50, 100 + Math.sin(t * 3) * 4], R: [50, 100 + Math.sin(t * 3 + 1) * 4] }),
  cheer: (t) => ({ L: [150, 168 + Math.sin(t * 12) * 8], R: [150, 168 + Math.sin(t * 12 + 2) * 8] }),
  thumbs: () => ({ L: [8, 4], R: [30, 168], thumb: 'R' }),
  thumbs2: () => ({ L: [30, 168], R: [30, 168], thumb: 'LR' }),
  think: () => ({ L: [8, 4], R: [70, -132], front: 'R' }),
  shrug: () => ({ L: [68, 150], R: [68, 150] }),
  hips: () => ({ L: [40, -40], R: [40, -40] }),
  // acting poses (the host is a character in the explanation, not just a presenter)
  ears: () => ({ L: [110, -149], R: [110, -149], front: 'LR' }),                       // hands over ears (bang coming!)
  scared: (t) => ({ L: [140, 170 + Math.sin(t * 30) * 6], R: [140, 170 + Math.sin(t * 30 + 1) * 6] }),   // arms up, trembling
  push: () => ({ L: [-70, -86], R: [76, 88] }),                                          // both hands shoving to screen-right
  carry: () => ({ L: [20, -70], R: [20, -70], front: 'LR' }),                             // holding something in front (hold draws it)
  run: (t) => ({ L: [35 * Math.sin(t * 12), 70], R: [-35 * Math.sin(t * 12), 70] }),     // use with walk: t * 12
  facepalm: () => ({ L: [8, 4], R: [62, -158], front: 'R' }),
  tired: () => ({ L: [4, 0], R: [4, 0] }),                                               // arms hanging
  dance: (t) => ({ L: [120 + Math.sin(t * 8) * 30, 170], R: [60 + Math.sin(t * 8) * 30, 10] }),
};

/**
 * The host standing with feet on (x, y).
 * o = { h: height px (900), dir: 1 faces right / -1 left (0 = straight at camera, default), pose: name in POSES or {L, R},
 *       t: film time (drives waving, breathing, blinking), mood: 'smile' | 'happy' | 'wow' | 'think' | 'wink' | 'sad' | 'sure' | 'scared' | 'dizzy' | 'laugh',
 *       talk: 0..1 mouth open (pass talk(t) from timing.js while the host speaks), look: [x, y] pupils -1..1,
 *       walk: phase in rad (legs + bob), hold: (x, y) => draw a prop in the RIGHT hand, holdL: same for the LEFT hand,
 *       blink: force 0..1,
 *       acting: mirror (swap the arms, so 'push' / 'point' go to screen-left), sit (o.y = the seat; legs bent toward dir or
 *       right), jump (px lifted off o.y), squash (0.7..1.3: >1 tall/stretched, <1 squashed, anchored at the feet),
 *       rot (radians, tilts the whole body about the feet: knocked back, dizzy spin), soot 0..1 (a sooty face after a bang:
 *       a temporary gag, the outfit never changes),
 *       feet: [[x, y], [x, y]] put the (left, right) foot on targets (pedals, pegs; knees bend toward dir),
 *       hands: [[x, y], [x, y]] put the hands on targets (handlebar), lean: radians, tilts the upper body about the hips,
 *       dizzy: true (stars orbit over the cap), sweat: true (a drop slides down beside the head). Always use these two
 *       flags, never draw head effects before host(): the body would cover them. }
 */
export function host(o = {}) {
  CUR = { ...HOST, ...(o.style || {}) };
  const h = o.h || 900, t = o.t || 0, d = o.dir ?? 0, r = h * 0.135;
  const sit = !!o.sit, legLen = h * 0.4735, baseY = (sit ? o.y + legLen : o.y) - (o.jump || 0);
  const sq = o.squash ?? 1;
  if (o.rot || sq !== 1) { ctx.save(); ctx.translate(o.x, baseY); ctx.rotate(o.rot || 0); ctx.scale(1 / Math.sqrt(sq), sq); ctx.translate(-o.x, -baseY); }
  const bob = o.walk != null ? Math.abs(Math.sin(o.walk)) * h * 0.012 : Math.sin(t * 2.2) * h * 0.003;
  const y = baseY - bob, x = o.x;
  const hy = y - h + r, top = hy + r * 0.9, th = h * 0.27, tw = r * 1.32, hip = top + th, lw = h * 0.013, ow = h * 0.0075;
  let pose = typeof o.pose === 'object' ? o.pose : (POSES[o.pose || 'idle'] || POSES.idle)(t);
  if (o.mirror) pose = { L: pose.R, R: pose.L, thumb: pose.thumb && pose.thumb.replace(/[LR]/g, (c) => (c === 'L' ? 'R' : 'L')), front: pose.front && pose.front.replace(/[LR]/g, (c) => (c === 'L' ? 'R' : 'L')) };
  // legs
  const sw = o.walk != null ? Math.sin(o.walk) : 0;
  for (const s of [-1, 1]) {
    const hx = x + s * tw * 0.2;
    if (o.feet) {                                // feet placed on targets (pedals, foot pegs): 2-bone IK, knees bend toward dir
      const [fx, fy] = o.feet[s < 0 ? 0 : 1], fw = d || 1, seg = (baseY - hip) * 0.52, [kx, ky, tx, ty] = ik2(hx, hip - 10, fx, fy, seg, seg, -fw);
      line([[hx, hip - 10], [kx, ky], [tx, ty]], C.ink, lw); ell(tx + fw * h * 0.016, ty, h * 0.032, h * 0.016, C.ink); continue;
    }
    if (sit) {                                   // thigh forward, shin down
      const fw = d || 1, kx = hx + fw * h * 0.17, ky = hip + h * 0.02, fx = kx + fw * h * 0.02, fy = hip + h * 0.21;
      line([[hx, hip - 10], [kx, ky], [fx, fy]], C.ink, lw); ell(fx + fw * h * 0.016, fy, h * 0.032, h * 0.016, C.ink); continue;
    }
    const fx = x + s * tw * 0.3 + (o.walk != null ? s * sw * h * 0.09 : 0), fy = baseY - (o.walk != null ? Math.max(0, s * sw) * h * 0.03 : 0);
    line([[hx, hip - 10], [lerp(hx, fx, 0.5) + s * 4, lerp(hip, fy, 0.5)], [fx, fy - h * 0.012]], C.ink, lw);
    ell(fx + (d || s) * h * 0.016, fy - h * 0.008, h * 0.032, h * 0.016, C.ink);
  }
  // lean: the upper body tilts about the hips (riding, bending over a machine); legs stay put
  if (o.lean) { ctx.save(); ctx.translate(x, hip); ctx.rotate(o.lean); ctx.translate(-x, -hip); }
  // torso: rounded tunic, shade on one side, gloss, badge
  ctx.save();
  rr(x - tw / 2, top, tw, th, [tw * 0.42, tw * 0.42, tw * 0.2, tw * 0.2]); ctx.fillStyle = CUR.body; ctx.fill(); ctx.clip();
  ctx.fillStyle = CUR.bodyDark; ctx.fillRect(x + tw * 0.18, top, tw, th);
  ell(x - tw * 0.22, top + th * 0.3, tw * 0.09, th * 0.2, 'rgba(255,255,255,0.35)', 0.2);
  ctx.restore();
  rr(x - tw / 2, top, tw, th, [tw * 0.42, tw * 0.42, tw * 0.2, tw * 0.2]); fo(null, ow);
  line([[x - tw * 0.5, hip - th * 0.16], [x + tw * 0.5, hip - th * 0.16]], CUR.bodyDark, ow * 0.8);
  if (CUR.badgeOn) { if (BRAND.logo) logoBadge(x - tw * 0.02, top + th * 0.43, tw * 0.28, ow); else badge(x - tw * 0.16, top + th * 0.42, tw * 0.14, ow); }
  // arms (behind the head unless the pose says front)
  const shY = top + th * 0.17, arm = (s) => {
    const [a1, a2] = pose[s > 0 ? 'R' : 'L'], sx = x + s * tw * 0.4, u = h * 0.15, f = h * 0.14;
    let ex = sx + s * Math.sin(rad(a1)) * u, ey = shY + Math.cos(rad(a1)) * u, hx = ex + s * Math.sin(rad(a2)) * f, hy2 = ey + Math.cos(rad(a2)) * f;
    if (o.hands && o.hands[s < 0 ? 0 : 1]) {      // hands placed on targets (handlebar): 2-bone IK, target given in world coords
      let [gx, gy] = o.hands[s < 0 ? 0 : 1];
      if (o.lean) { const c = Math.cos(-o.lean), sn = Math.sin(-o.lean), dx = gx - x, dy = gy - hip; gx = x + dx * c - dy * sn; gy = hip + dx * sn + dy * c; }
      [ex, ey, hx, hy2] = ik2(sx, shY, gx, gy, u, f, gx >= sx ? 1 : -1);        // elbows hang below the reach line
    }
    line([[sx, shY], [ex, ey], [hx, hy2]], C.ink, lw);
    if (pose.thumb && pose.thumb.includes(s > 0 ? 'R' : 'L')) { rr(hx - h * 0.009, hy2 - h * 0.05, h * 0.018, h * 0.045, h * 0.009); ctx.fillStyle = C.ink; ctx.fill(); circle(hx, hy2, h * 0.024, C.ink); }
    else circle(hx, hy2, h * 0.014, C.ink);
    if (s > 0 && o.hold) o.hold(hx, hy2);
    if (s < 0 && o.holdL) o.holdL(hx, hy2);
  };
  const fr = pose.front || '';
  if (!fr.includes('L')) arm(-1); if (!fr.includes('R')) arm(1);
  head(x, hy, r, d, o, t, ow);
  if (fr.includes('L')) arm(-1); if (fr.includes('R')) arm(1);
  // head effects are drawn LAST, so nothing of the host can cover them; they ride along with jump / rot / lean / squash
  if (o.dizzy) dizzyStars(x, hy - r * 1.05, r, t);
  if (o.sweat) sweatDrop(x + (d < 0 ? -1 : 1) * r * 1.05, hy - r * 0.35, r, t);
  if (o.lean) ctx.restore();
  if (o.rot || sq !== 1) ctx.restore();
}

// stars orbiting ABOVE the cap (a flat ring over the head, never behind it)
function star(x, y, R, rot) {
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr2 = i % 2 ? R * 0.45 : R; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fillStyle = '#FFD23F'; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = R * 0.22; ctx.strokeStyle = C.ink; ctx.stroke();
}
function dizzyStars(x, y, r, t) {
  for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3, dep = (Math.sin(a) + 1) / 2; star(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.22, r * (0.2 + 0.08 * dep), t * 3 + i); }
}
// a sweat drop that slides down beside the head (loops every 0.9 s)
function sweatDrop(x, y, r, t) {
  const k = (t % 0.9) / 0.9, s = r * 0.2; ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(x, y + k * r * 0.5);
  ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.bezierCurveTo(s * 0.9, -s * 0.4, s, s * 0.9, 0, s); ctx.bezierCurveTo(-s, s * 0.9, -s * 0.9, -s * 0.4, 0, -s * 1.6); ctx.closePath();
  ctx.fillStyle = '#8FD3FF'; ctx.fill(); ctx.lineWidth = s * 0.28; ctx.strokeStyle = C.ink; ctx.stroke();
  circle(-s * 0.3, -s * 0.1, s * 0.22, 'rgba(255,255,255,0.85)'); ctx.restore();
}

/** 2-bone IK: from (ax, ay) reach (bx, by) with segments l1, l2; bend = +1 / -1 picks the elbow / knee side. -> [jx, jy, ex, ey] */
export function ik2(ax, ay, bx, by, l1, l2, bend = 1) {
  const dx = bx - ax, dy = by - ay; let d = Math.hypot(dx, dy) || 1e-6; const mx = (l1 + l2) * 0.999;
  let tx = bx, ty = by; if (d > mx) { tx = ax + dx / d * mx; ty = ay + dy / d * mx; d = mx; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - a * a)), px = ax + dx / d * a, py = ay + dy / d * a;
  return [px - bend * hgt * dy / d, py + bend * hgt * dx / d, tx, ty];
}

// the channel logo as a round chest badge: logo clipped to a circle, thin cyan rim, ink outline
function logoBadge(x, y, r, ow) {
  circle(x + r * 0.06, y + r * 0.1, r, 'rgba(0,0,0,0.22)');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.fillStyle = BRAND.ink; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.drawImage(BRAND.logo, x - r, y - r, r * 2, r * 2); ctx.restore();
  circle(x, y, r * 0.93, null, BRAND.cyan, ow * 0.45);
  circle(x, y, r, null, C.ink, ow * 0.7);
}
function badge(x, y, r, ow) {
  circle(x, y, r, CUR.badge, C.ink, ow * 0.7);
  circle(x, y - r * 0.15, r * 0.42, C.white); rr(x - r * 0.2, y + r * 0.18, r * 0.4, r * 0.3, r * 0.08); ctx.fillStyle = C.ink; ctx.fill();
}

export function head(x, hy, r, d, o = {}, t = 0, ow = r * 0.055) {
  if (!CUR) CUR = HOST;
  // glossy head
  ctx.save(); circle(x, hy, r, CUR.head); ctx.beginPath(); ctx.arc(x, hy, r, 0, TAU); ctx.clip();
  ell(x + r * 0.35, hy + r * 0.45, r * 0.95, r * 0.75, CUR.headShade, -0.4); ell(x + r * 0.2, hy + r * 0.2, r * 0.95, r * 0.85, CUR.head, -0.4);
  ctx.restore();
  ell(x - r * 0.48, hy - r * 0.05, r * 0.1, r * 0.2, 'rgba(255,255,255,0.95)', 0.35);
  circle(x, hy, r, null, C.ink, ow);
  if (o.soot > 0) {                                // sooty face after a bang (temporary gag)
    ctx.save(); ctx.beginPath(); ctx.arc(x, hy, r - ow / 2, 0, TAU); ctx.clip(); ctx.globalAlpha = clamp(o.soot) * 0.85;
    for (const [dx, dy, rr2] of [[-0.45, 0.35, 0.42], [0.4, 0.45, 0.38], [0.05, 0.62, 0.35], [-0.6, -0.15, 0.25], [0.55, -0.05, 0.22]]) circle(x + dx * r, hy + dy * r, rr2 * r, '#5A5560');
    ctx.restore();
  }
  face(x + d * r * 0.16, hy + r * 0.1, r, d, o, t);
  cap(x, hy, r, d || 1, ow);
}

function cap(x, hy, r, d, ow) {
  const hat = CUR.hat;
  if (hat === 'none') return;
  if (hat === 'hair') { for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x + k * r * 0.18 - r * 0.12, hy - r * 0.9 + Math.abs(k) * r * 0.05); ctx.lineTo(x + k * r * 0.2, hy - r * 1.22 + Math.abs(k) * r * 0.08); ctx.lineTo(x + k * r * 0.18 + r * 0.12, hy - r * 0.9 + Math.abs(k) * r * 0.05); fo(C.ink, 0); } return; }
  if (hat === 'bow') { ctx.save(); ctx.translate(x + d * r * 0.55, hy - r * 0.8); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * r * 0.38, -r * 0.22); ctx.lineTo(s * r * 0.38, r * 0.22); ctx.closePath(); fo(CUR.cap, ow); } circle(0, 0, r * 0.1, CUR.capDark, C.ink, ow); ctx.restore(); return; }
  if (hat === 'tophat') { rr(x - r * 0.55, hy - r * 1.75, r * 1.1, r * 0.95, r * 0.06); fo(CUR.cap, ow); rr(x - r * 0.55, hy - r * 1.05, r * 1.1, r * 0.18, 0); fo(CUR.capDark, 0); rr(x - r * 0.9, hy - r * 0.92, r * 1.8, r * 0.16, r * 0.08); fo(CUR.cap, ow); return; }
  if (hat === 'beanie') { ctx.beginPath(); ctx.arc(x, hy - r * 0.15, r * 0.98, Math.PI, TAU); ctx.closePath(); fo(CUR.cap, ow); rr(x - r * 1.02, hy - r * 0.32, r * 2.04, r * 0.3, r * 0.14); fo(CUR.capDark, ow); circle(x, hy - r * 1.15, r * 0.18, C.white, C.ink, ow); return; }
  // dome
  ctx.beginPath(); ctx.arc(x, hy - r * 0.05, r * 1.03, Math.PI * 1.06, Math.PI * 1.94); ctx.quadraticCurveTo(x, hy - r * 0.32, x - r * 1.0, hy - r * 0.3); fo(CUR.cap, ow);
  ctx.save(); ctx.beginPath(); ctx.arc(x, hy - r * 0.05, r * 1.03, Math.PI * 1.06, Math.PI * 1.94); ctx.quadraticCurveTo(x, hy - r * 0.32, x - r * 1.0, hy - r * 0.3); ctx.clip();
  ell(x + d * r * 0.55, hy - r * 0.55, r * 0.5, r * 0.6, CUR.capDark); ell(x - d * r * 0.4, hy - r * 0.78, r * 0.25, r * 0.1, 'rgba(255,255,255,0.35)', -0.3 * d); ctx.restore();
  // brim toward the facing side
  ctx.beginPath(); ctx.moveTo(x + d * r * 0.2, hy - r * 0.38); ctx.quadraticCurveTo(x + d * r * 1.25, hy - r * 0.48, x + d * r * 1.38, hy - r * 0.3);
  ctx.quadraticCurveTo(x + d * r * 1.0, hy - r * 0.22, x + d * r * 0.2, hy - r * 0.26); ctx.closePath(); fo(CUR.capDark, ow);
  circle(x - d * r * 0.05, hy - r * 1.06, r * 0.11, CUR.button, C.ink, ow * 0.8);
}

function face(fx, fy, r, d, o, t) {
  const m = o.mood || 'smile', lk = o.look || [d * 0.4, 0];
  const auto = ((t + 0.7) % 3.6) < 0.12 ? 1 : 0, blink = o.blink ?? auto;
  const ex = r * 0.3, ey = -r * 0.06, big = m === 'wow' || m === 'scared' ? 1.28 : 1;
  ctx.lineCap = 'round'; ctx.strokeStyle = C.ink;
  // blush
  for (const s of [-1, 1]) ell(fx + s * r * 0.5, fy + r * 0.24, r * 0.14, r * 0.07, C.blush);
  // eyes
  for (const s of [-1, 1]) {
    const cx = fx + s * ex, cy = fy + ey;
    if (m === 'dizzy') {                           // spiral eyes
      ctx.beginPath(); for (let a = 0; a < TAU * 2.2; a += 0.2) { const rr2 = r * 0.012 + a * r * 0.009; ctx.lineTo(cx + Math.cos(a + t * 8 * s) * rr2, cy + Math.sin(a + t * 8 * s) * rr2); }
      ctx.lineWidth = r * 0.035; ctx.stroke(); continue;
    }
    const arcEye = m === 'happy' || m === 'laugh' || (m === 'wink' && s < 0) || blink > 0.5;
    if (arcEye) { ctx.beginPath(); if (blink > 0.5 && m !== 'happy') { ctx.moveTo(cx - r * 0.1, cy); ctx.lineTo(cx + r * 0.1, cy); } else ctx.arc(cx, cy + r * 0.06, r * 0.11, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = r * 0.06; ctx.stroke(); continue; }
    ell(cx + lk[0] * r * 0.05, cy + lk[1] * r * 0.05, r * 0.085 * big, r * 0.12 * big, C.ink);
    circle(cx + lk[0] * r * 0.05 + r * 0.03, cy + lk[1] * r * 0.05 - r * 0.045, r * 0.03 * big, C.white);
  }
  // brows: inner end (toward the nose) and outer end
  ctx.lineWidth = r * 0.05;
  for (const s of [-1, 1]) {
    const bx = fx + s * ex, by = fy - r * 0.3 - (m === 'wow' ? r * 0.08 : 0) - (m === 'think' && s > 0 ? r * 0.07 : 0);
    const innerUp = m === 'sad' || m === 'scared' ? r * 0.07 : m === 'sure' ? -r * 0.05 : 0;
    ctx.beginPath(); ctx.moveTo(bx - s * r * 0.1, by - innerUp); ctx.lineTo(bx + s * r * 0.1, by); ctx.stroke();
  }
  // mouth
  const mx = fx, my = fy + r * 0.36, tk = m === 'laugh' ? Math.max(clamp(o.talk || 0), 0.75 + Math.sin(t * 22) * 0.15) : clamp(o.talk || 0);
  if (tk <= 0.06 && (m === 'scared' || m === 'dizzy')) {   // wobbly mouth
    ctx.beginPath(); for (let k = 0; k <= 8; k++) ctx.lineTo(mx - r * 0.16 + k * r * 0.04, my + (k % 2 ? -1 : 1) * r * 0.035); ctx.lineWidth = r * 0.045; ctx.stroke();
  } else if (tk > 0.06 || m === 'wow') {
    const oh = m === 'wow' && tk < 0.06 ? r * 0.14 : r * (0.05 + 0.2 * tk), ow = m === 'wow' ? r * 0.12 : r * (0.16 + 0.06 * tk);
    ctx.save(); ell(mx, my + oh * 0.3, ow, oh, '#7A2630'); ctx.clip(); ell(mx, my + oh * 0.3 + oh * 0.75, ow * 0.7, oh * 0.55, '#F07C8C'); ctx.restore();
    ell(mx, my + oh * 0.3, ow, oh, null, 0, C.ink, r * 0.035);
  } else if (m === 'happy' || m === 'wink') {
    ctx.beginPath(); ctx.moveTo(mx - r * 0.18, my - r * 0.02); ctx.quadraticCurveTo(mx, my + r * 0.3, mx + r * 0.18, my - r * 0.02); ctx.closePath(); fo('#7A2630', r * 0.035);
    ctx.save(); ctx.clip(); ell(mx, my + r * 0.16, r * 0.1, r * 0.06, '#F07C8C'); ctx.restore();
  } else if (m === 'sad') { ctx.beginPath(); ctx.arc(mx, my + r * 0.12, r * 0.1, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = r * 0.05; ctx.stroke(); }
  else if (m === 'think') { ctx.beginPath(); ctx.moveTo(mx - r * 0.08, my + r * 0.02); ctx.lineTo(mx + r * 0.1, my - r * 0.02); ctx.lineWidth = r * 0.05; ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(mx, my - r * 0.04, r * 0.12, Math.PI * 0.15, Math.PI * 0.85); ctx.lineWidth = r * 0.05; ctx.stroke(); }
}

/**
 * Corner cameo during the explanation: the host's bust in a round window bottom-right (above the captions),
 * sliding in and out, with a little reaction bubble. Keep the explanation art clear of x > 700, y 990-1400 while it shows.
 * o = { at: show time (shot-local), until: hide time, mood, pose, bubble: '!' | '?' | 'idea' | 'wow' | short text, t, talk }
 */
export function cameo(lt, o = {}) {
  const at = o.at ?? 0, until = o.until ?? 1e9;
  const inn = clamp((lt - at) / 0.35), out = clamp((lt - until) / 0.3); const k = easeOutBack(inn) * (1 - out * out);
  if (k <= 0.001) return;
  const R = 160, cx = 880 + (1 - k) * 420, cy = 1210;
  ctx.save();
  circle(cx + 8, cy + 10, R, 'rgba(0,0,0,0.18)');
  circle(cx, cy, R, C.skyLight); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  host({ x: cx, y: cy - 10 + 760 * 0.865, h: 760, dir: -1, pose: o.pose || 'idle', mood: o.mood || 'wow', t: o.t ?? lt, talk: o.talk || 0, look: [-0.8, -0.2] });
  ctx.restore();
  circle(cx, cy, R, null, C.ink, 9); circle(cx, cy, R - 9, null, C.white, 6);
  if (o.bubble) {
    const bk = easeOutBack(clamp((lt - at - 0.25) / 0.3)) * (1 - out);
    if (bk > 0.01) {
      ctx.save(); ctx.translate(cx - 150, cy - 150); ctx.scale(bk, bk);
      ctx.beginPath(); ctx.moveTo(40, 40); ctx.lineTo(90, 80); ctx.lineTo(10, 55); ctx.closePath(); fo(C.white, 6);
      const isTxt = !['!', '?', 'idea'].includes(o.bubble); ctx.font = `900 ${isTxt ? 46 : 70}px Inter, NotoTamil, sans-serif`;
      const w = isTxt ? Math.max(110, ctx.measureText(o.bubble).width + 50) : 110;
      rr(-w / 2, -55, w, 110, 55); fo(C.white, 6);
      if (o.bubble === 'idea') bulbIcon(0, 0, 0.9);
      else { ctx.fillStyle = o.bubble === '!' ? C.red : C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.bubble, 0, 4); }
      ctx.restore();
    }
  }
}
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return t <= 0 ? 0 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export function bulbIcon(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  circle(0, -8, 28, C.yellow, C.ink, 5); rr(-14, 16, 28, 18, 4); fo(C.grey, 5);
  ctx.restore();
}
