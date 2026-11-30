// Starter art kit (from "The flood that stepped back"): copy it into each project and grow it. Hand-painted paper relief: flat shapes, soft gradients,
// warm lamp-gold focal light against a cool storm. Everything is a pure function of time and stable seeds.
import {ctx, W, H, TAU, clamp, lerp, rnd, seg, eo, eio, circle, ell, rr} from './core/lib.js';

export const PAL = {
  gold: '#f0bc6b', paleGold: '#ffdda4', lampCore: '#fff1c4', flame: '#ffb24d',
  saffron: '#d9682b', saffronLight: '#ee8b45', saffronDark: '#8f3a18',
  white: '#efe6d2', whiteShade: '#c9bea6', whiteWet: '#b9b7aa',
  skin: '#b07a55', skinShade: '#7f5238', skinLight: '#c99470',
  sSkin: '#b98257', sSkinShade: '#87573a',
  ink: '#1a1418', hair: '#1d1a1f',
  mud: '#3b2c22', mudLight: '#5a4332', stone: '#8d7d6d', stoneLight: '#b7a58f', stoneDark: '#4f4540',
  flood: ['#3e2e22', '#5a4330', '#6f553b', '#87694a'], foam: '#e4d6bb',
};

// ---------- primitives ----------
export function shape(trace, fill, edge, width = 2) {
  ctx.beginPath(); trace(ctx); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
}
export function poly(points, fill, edge, width) {
  shape(p => { p.moveTo(...points[0]); points.slice(1).forEach(q => p.lineTo(...q)); }, fill, edge, width);
}
export function stroke(points, color, width, cap = 'round') {
  ctx.beginPath(); ctx.moveTo(...points[0]);
  for (const q of points.slice(1)) ctx.lineTo(...q);
  ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = cap; ctx.strokeStyle = color; ctx.stroke();
}
export function curve(points, color, width) { // smooth polyline through points
  ctx.beginPath(); ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  ctx.lineTo(...points.at(-1));
  ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.stroke();
}
export function rect(x, y, w, h, color, radius = 2) { rr(x, y, w, h, radius); ctx.fillStyle = color; ctx.fill(); }
export function linear(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
}
export function radial(x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
}
/** soft additive glow */
export function glow(x, y, r, color = '#ffc77a', alpha = 0.5) {
  if (alpha <= 0.002 || r <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = radial(x, y, r, [[0, color], [0.35, color + '88'], [1, color + '00']]);
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}
export function fill(color) { ctx.fillStyle = color; ctx.fillRect(-600, -600, W + 1200, H + 1200); }
export function alpha(a, fn) { if (a <= 0.002) return; ctx.save(); ctx.globalAlpha *= clamp(a); fn(); ctx.restore(); }
export function at(x, y, s, fn, rot = 0) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(s, Math.abs(s)); fn(); ctx.restore(); }

// ---------- camera ----------
/** Linear camera across the whole shot (2D lesson: moves that last the shot). from/to = [cx, cy, zoom]. */
export function camera(lt, from, to, dur = 4.6, ease = 0.25) {
  const u = clamp(lt / dur);
  const k = lerp(u, eio(u), ease);
  const cx = lerp(from[0], to[0], k), cy = lerp(from[1], to[1], k), z = lerp(from[2], to[2], k);
  ctx.translate(540, 960); ctx.scale(z, z); ctx.translate(-cx, -cy);
  return {cx, cy, z, dx: cx - 540, dy: cy - 960};
}
/** draw a layer with parallax: depth 0 = locked to camera (far sky), 1 = moves with the world, >1 = foreground */
export function layer(cam, depth, fn) {
  ctx.save(); ctx.translate(cam.dx * (1 - depth), cam.dy * (1 - depth)); fn(); ctx.restore();
}

// ---------- weather ----------
export function stormSky(t, {top = '#0a131d', mid = '#1c2c37', low = '#3a4548', glowAt = null, warm = 0} = {}) {
  fill(linear(0, -200, 0, 1300, [[0, top], [0.55, mid], [1, low]]));
  // rolling cloud banks: layered dark ellipses drifting at different speeds
  for (let row = 0; row < 4; row++) {
    const y = -40 + row * 170, speed = 14 + row * 9;
    for (let i = 0; i < 9; i++) {
      const x = ((rnd(i + row * 17) * 1700 + t * speed) % 1700) - 300;
      const rx = 190 + rnd(i * 3 + row) * 170, ry = 60 + rnd(i + 9 + row) * 50;
      ell(x, y + rnd(i + 31) * 80, rx, ry, row % 2 ? '#15222cb8' : '#25343ec0');
      ell(x - 20, y + rnd(i + 31) * 80 - ry * 0.45, rx * 0.8, ry * 0.5, '#3b4a52' + (row < 2 ? '55' : '30'));
    }
  }
  if (glowAt) glow(glowAt[0], glowAt[1], glowAt[2] || 520, '#ffbf6e', 0.35 + warm * 0.5);
}

/** brightness 0..1 of a lightning flash at time t, flashes at the given times */
export function flashAt(t, times) {
  let v = 0;
  for (const f of times) {
    const d = t - f;
    if (d < 0 || d > 0.6) continue;
    v = Math.max(v, Math.exp(-d * 9) * (d < 0.07 ? 1 : 0.75) + (d > 0.12 && d < 0.2 ? 0.45 : 0));
  }
  return clamp(v);
}
export function bolt(x, y0, y1, seed, a) {
  if (a <= 0.02) return;
  const pts = [[x, y0]];
  let cx = x;
  for (let i = 1; i <= 9; i++) { cx += (rnd(seed + i) - 0.5) * 90; pts.push([cx, lerp(y0, y1, i / 9)]); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  stroke(pts, '#9fc3ff55', 22); stroke(pts, '#d6e6ff', 6); stroke(pts, '#ffffff', 2.5);
  const k = 4, br = [pts[k]];
  for (let i = 1; i < 4; i++) br.push([pts[k][0] + i * 38 + rnd(seed + 40 + i) * 30, pts[k][1] + i * 55]);
  stroke(br, '#d6e6ff', 3);
  ctx.restore();
}
export function flashWash(v, color = '#c9dcff') {
  if (v <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = v * 0.38; fill(color); ctx.restore();
}

/** slanted rain in three depth layers. density 0..1, wind slant */
export function rain(t, density = 1, {slant = -0.22, seed = 0, lit = null} = {}) {
  if (density <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round';
  const layers = [[90, 1500, 0.9, '#a9bfcc', 0.18, 18], [70, 2100, 1.4, '#c3d4dc', 0.24, 30], [30, 2800, 2.4, '#dce7ec', 0.32, 52]];
  layers.forEach(([n, speed, w, col, a, len], li) => {
    const count = Math.round(n * density);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = a;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const s = i + li * 500 + seed;
      const x0 = rnd(s) * 1500 - 200;
      const y = ((rnd(s + 77) * 2300 + t * speed) % 2300) - 250;
      const x = x0 + (y + 250) * slant;
      ctx.moveTo(x, y); ctx.lineTo(x + len * slant * 2.2, y + len * 2.2);
    }
    ctx.stroke();
  });
  if (lit) { // rain catching a warm light
    const [lx, ly, lr] = lit;
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffd28a'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 * density;
    ctx.beginPath();
    for (let i = 0; i < 60 * density; i++) {
      const y = ((rnd(i + 900) * 2300 + t * 2000) % 2300) - 250;
      const x = lx + (rnd(i + 901) - 0.5) * lr * 1.6 + (y - ly) * slant;
      if (Math.hypot(x - lx, y - ly) > lr) continue;
      ctx.moveTo(x, y); ctx.lineTo(x + 40 * slant, y + 40);
    }
    ctx.stroke();
  }
  ctx.restore();
}
/** little splash rings where rain hits a surface band [y0, y1] */
export function rainSplashes(t, y0, y1, density = 1, color = '#d9e4e8') {
  if (density <= 0.01) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2;
  for (let i = 0; i < 40 * density; i++) {
    const life = (t * 3 + rnd(i + 5)) % 1;
    const x = rnd(i + 60 + Math.floor(t * 3 + rnd(i + 5)) * 13) * 1180 - 50;
    const y = lerp(y0, y1, rnd(i + 99));
    ctx.globalAlpha = (1 - life) * 0.5;
    ctx.beginPath(); ctx.ellipse(x, y, 4 + life * 22, 1.5 + life * 5, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// ---------- the river ----------
/**
 * River seen from the bank, flowing right -> left across the frame, receding upward into depth.
 * top = far-bank waterline y, bottom = near waterline y. rage 0..1 (wave height, speed, foam),
 * calm 0..1 (blend to a still, reflective dawn/gold river), gold = warm light column x (or null).
 */
export function river(t, top, bottom, {rage = 1, calm = 0, flowX = 1, goldX = null, goldA = 0, dawn = 0} = {}) {
  const rows = 18;
  const brown = PAL.flood, still = dawn ? ['#3c3550', '#6a5868', '#a5806e', '#d9ab78'] : ['#1f1a17', '#2e2620', '#45372a', '#5e4a34'];
  const base = linear(0, top, 0, bottom + 200, [[0, mix('#5d4836', still[2], calm)], [1, mix('#2a1f17', still[0], calm)]]);
  poly([[-400, top], [1480, top], [1480, bottom + 400], [-400, bottom + 400]], base);
  for (let r = 0; r < rows; r++) {
    const q = r / (rows - 1); // 0 far .. 1 near
    const y = lerp(top, bottom, Math.pow(q, 1.5));
    const amp = (3 + q * 46) * rage * (1 - calm * 0.92);
    const wl = (80 + q * 300) * (0.8 + rnd(r + 40) * 0.5);
    const speed = (70 + q * 520) * rage * (1 - calm * 0.85) * flowX + 16;
    const ph = t * speed;
    const lightC = mix(['#6f5539', '#634b33', '#7a5e40'][r % 3], still[3], calm);
    const darkC = mix(['#21170f', '#2b1f15', '#251a12'][r % 3], still[0], calm);
    const pts = [];
    for (let x = -420; x <= 1500; x += 24) {
      const u = (x + ph) / wl * TAU + r * 1.7;
      // sharp-crested (trochoid-like) waves: crests narrow, troughs wide
      const wave = Math.pow((Math.sin(u) + 1) / 2, 1.8) * 2 - 1;
      pts.push([x, y - amp * (wave * 0.75 + Math.sin((x + ph * 1.3) / (wl * 0.47) * TAU + r) * 0.25)]);
    }
    const g = linear(0, y - amp, 0, y + amp + 60 + q * 120, [[0, lightC], [0.35, mix(lightC, darkC, 0.45)], [1, darkC]]);
    shape(p => { p.moveTo(...pts[0]); pts.forEach(pp => p.lineTo(...pp)); p.lineTo(1500, bottom + 400); p.lineTo(-420, bottom + 400); }, g);
    // foam on crests
    const foamA = rage * (1 - calm) * (0.15 + q * 0.75);
    if (foamA > 0.02) {
      ctx.save(); ctx.globalAlpha = foamA; ctx.strokeStyle = PAL.foam; ctx.lineCap = 'round';
      for (let i = 1; i < pts.length - 1; i++) {
        if (pts[i][1] < pts[i - 1][1] && pts[i][1] <= pts[i + 1][1] && rnd(Math.floor((pts[i][0] + ph) / wl) * 7 + r * 13) > 0.42) { // some crests break
          const len = 26 + q * 110;
          ctx.lineWidth = 2 + q * 7;
          ctx.beginPath(); ctx.moveTo(pts[i][0] - len * 0.7, pts[i][1] + 4 + q * 6); ctx.quadraticCurveTo(pts[i][0] - len * 0.1, pts[i][1] - 4, pts[i][0] + len * 0.45, pts[i][1] + 3);
          ctx.stroke();
          if (q > 0.35) for (let k = 0; k < 4; k++) circle(pts[i][0] - len * 0.5 + rnd(i * 7 + k + r) * len, pts[i][1] + 10 + rnd(i + k * 3) * 30 * q, 2 + q * 3 * rnd(k + i), '#e8dcc4');
        }
      }
      ctx.restore();
    }
    if (calm > 0.05) {
      ctx.save(); ctx.globalAlpha = calm * (0.25 + q * 0.35);
      for (let j = 0; j < 5; j++) {
        const x = ((rnd(r * 9 + j) * 1300 - t * (8 + q * 20)) % 1300 + 1300) % 1300 - 100;
        stroke([[x, y + 4], [x + 40 + q * 120, y + 4]], dawn ? '#ffe2b0' : '#e7c48a', 1 + q * 2);
      }
      ctx.restore();
    }
  }
  // streaks of current
  ctx.save(); ctx.globalAlpha = 0.18 * rage * (1 - calm); ctx.strokeStyle = PAL.foam; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 60; i++) {
    const q = rnd(i + 3), y = lerp(top, bottom, Math.pow(q, 1.4)) + 6;
    const x = 1500 - ((rnd(i) * 1900 + t * (160 + q * 650) * rage) % 1900);
    ctx.moveTo(x, y); ctx.lineTo(x + 30 + q * 110, y);
  }
  ctx.stroke(); ctx.restore();
  // warm light column on the water
  if (goldX != null && goldA > 0.01) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const q = i / 25, y = lerp(top, bottom, Math.pow(q, 1.5));
      const w = (12 + q * 120) * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7));
      ctx.globalAlpha = goldA * (0.55 - q * 0.3);
      stroke([[goldX - w + Math.sin(t * 2 + i) * 14 * (1 - calm), y], [goldX + w + Math.sin(t * 2 + i) * 14 * (1 - calm), y]], '#ffc673', 2 + q * 6);
    }
    ctx.restore();
  }
}
function hex(c) { const n = parseInt(c.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function mix(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join('');
}
/** a broken branch tumbling on the current */
export function branch(x, y, s, rot) {
  at(x, y, s, () => {
    stroke([[-120, 0], [-20, -6], [110, 8]], '#2a1d15', 18);
    stroke([[-20, -6], [30, -60], [50, -95]], '#2a1d15', 9);
    stroke([[40, 2], [90, -40]], '#2a1d15', 7);
    for (let i = 0; i < 8; i++) ell(20 + rnd(i) * 80 - 40, -60 + rnd(i + 3) * 40, 22, 9, i % 2 ? '#2f4030' : '#3e5236', rnd(i) * 3);
  }, rot);
}
/** foam spray burst, p 0..1 */
export function spray(x, y, s, t, seed = 0, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 26; i++) {
    const life = (t * 1.4 + rnd(i + seed)) % 1;
    const ang = -Math.PI / 2 + (rnd(i + seed + 7) - 0.5) * 2.2;
    const v = (90 + rnd(i + 11) * 200) * s;
    const px = x + Math.cos(ang) * v * life, py = y + Math.sin(ang) * v * life + 260 * s * life * life;
    circle(px, py, (3 + rnd(i) * 6) * s * (1 - life * 0.6), i % 3 ? '#e8dcc4cc' : '#ffffffaa');
  }
  ctx.restore();
}

// ---------- land and architecture ----------
export function bank(y, color = PAL.mud, edge = PAL.mudLight, seed = 0, wobble = 26) {
  const pts = [];
  for (let x = -420; x <= 1500; x += 60) pts.push([x, y + Math.sin(x * 0.006 + seed) * wobble + rnd(x + seed) * 12]);
  shape(p => { p.moveTo(...pts[0]); pts.forEach(q => p.lineTo(...q)); p.lineTo(1500, 2600); p.lineTo(-420, 2600); }, color);
  curve(pts, edge, 6);
  return pts;
}
export function grass(x, y, s, t, color = '#2f3d2c', wind = 1) {
  at(x, y, s, () => {
    for (let i = 0; i < 7; i++) {
      const bend = Math.sin(t * 2.4 + i + x * 0.01) * 10 * wind;
      shape(p => { p.moveTo(-14 + i * 4, 0); p.quadraticCurveTo(-20 + i * 7 + bend * 0.5, -40, -30 + i * 10 + bend, -80 - rnd(i + x) * 40); p.quadraticCurveTo(-12 + i * 6, -30, 0 + i * 4, 0); }, color);
    }
  });
}
export function palm(x, y, s, t, color = '#17241f', wind = 1) {
  at(x, y, s, () => {
    shape(p => { p.moveTo(-16, 0); p.quadraticCurveTo(-30, -260, 10, -520); p.lineTo(26, -515); p.quadraticCurveTo(-6, -260, 16, 0); }, color);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.38 + Math.sin(t * 1.9 + i) * 0.07 * wind - 0.15 * wind;
      const L = 230 + rnd(i) * 70;
      const ex = 18 + Math.cos(a) * L, ey = -520 + Math.sin(a) * L * 0.75 + 70;
      shape(p => { p.moveTo(18, -520); p.quadraticCurveTo((18 + ex) / 2 + 30, Math.min(-520, ey) - 60, ex, ey); p.quadraticCurveTo((18 + ex) / 2, -500, 18, -510); }, color);
    }
  });
}

export function lamp(x, y, s, t, on = 1, seed = 0) {
  at(x, y, s, () => {
    shape(p => { p.moveTo(-40, 0); p.quadraticCurveTo(-30, 28, 0, 29); p.quadraticCurveTo(30, 28, 40, 0); }, linear(0, 0, 0, 30, [[0, '#dba157'], [0.6, '#905344'], [1, '#522c31']]), '#d4a066', 1.5);
    ell(0, 0, 40, 8, '#482b2b');
    if (on > 0.01) {
      ctx.save(); ctx.globalAlpha *= on;
      const bend = Math.sin(t * 7 + seed * 3.1) * 5;
      shape(p => { p.moveTo(-8, 1); p.bezierCurveTo(-16, -8, -10, -30, 2 + bend, -50); p.bezierCurveTo(6, -28, 16, -14, 8, 1); }, '#ef993d');
      shape(p => { p.moveTo(-3, 0); p.quadraticCurveTo(-8, -10, 1 + bend * 0.5, -30); p.quadraticCurveTo(10, -10, 4, 0); }, '#ffe7a8');
      ctx.restore();
      glow(0, -22, 150, '#ffb14e', 0.55 * on * (0.9 + 0.1 * Math.sin(t * 11 + seed)));
    }
  });
}

/** a riverside matha: stepped ghat to the water, pillared hall, small tower. x centre, y = top of the steps */
export function matha(x, y, s, t, {lamps = 1, glowA = 1, wet = 1} = {}) {
  at(x, y, s, () => {
    if (glowA > 0.01) glow(0, -170, 520, '#ffb560', 0.45 * glowA);
    // tower
    const face = linear(-120, -520, 120, -300, [[0, '#6f5547'], [0.45, '#b98d64'], [1, '#62493f']]);
    for (let i = 0; i < 4; i++) {
      const w = 120 - i * 24, y0 = -300 - i * 58;
      poly([[-w, y0], [w, y0], [w - 10, y0 - 50], [-w + 10, y0 - 50]], face, '#4a3731', 2);
      stroke([[-w, y0 - 2], [w, y0 - 2]], '#d8b07e', 3);
    }
    shape(p => { p.moveTo(-34, -532); p.quadraticCurveTo(0, -600, 34, -532); }, '#c99b5e');
    stroke([[0, -598], [0, -630]], PAL.gold, 4); circle(0, -632, 6, PAL.paleGold);
    // hall
    rect(-300, -300, 600, 34, '#9a8268');
    stroke([[-300, -300], [300, -300]], '#d9b98c', 4);
    poly([[-330, -300], [330, -300], [300, -340], [-300, -340]], '#6d5849');
    rect(-290, -266, 580, 266, '#3a2c2a');
    glow(0, -120, 300, '#ffa64a', 0.5 * glowA);
    rect(-290, -266, 580, 266, radial(0, -100, 330, [[0, '#ffb86a' + (glowA > 0.5 ? 'aa' : '55')], [1, '#ffb86a00']]));
    for (let i = 0; i < 7; i++) {
      const px = -270 + i * 90;
      rect(px - 13, -266, 26, 266, '#b49674');
      rect(px - 13, -266, 8, 266, '#d6bd98');
      rect(px - 20, -266, 40, 16, '#8a7058');
      rect(px - 20, -14, 40, 14, '#8a7058');
    }
    // steps down to the river
    for (let i = 0; i < 9; i++) {
      const w = 340 + i * 46, yy = i * 34;
      poly([[-w, yy], [w, yy], [w + 18, yy + 34], [-w - 18, yy + 34]], i % 2 ? '#7d6c5e' : '#958272');
      stroke([[-w, yy], [w, yy]], i * 0.12 > 1 - wet ? '#c2ae95aa' : '#c9b59b', 3);
    }
    if (lamps > 0.01) for (let i = 0; i < 6; i++) lamp(-250 + i * 100, -8, 0.6, t, clamp(lamps * 6 - i), i);
  });
}

/** distant shrine silhouette with warm windows (used across the water) */
export function farShrine(x, y, s, t, warm = 1) {
  at(x, y, s, () => {
    glow(0, -80, 340, '#ffb35c', 0.5 * warm);
    poly([[-150, 0], [-140, -110], [-60, -110], [-50, -190], [-30, -250], [0, -290], [30, -250], [50, -190], [60, -110], [140, -110], [150, 0]], '#141a20');
    for (let i = 0; i < 5; i++) rect(-110 + i * 50, -80, 18, 34, '#ffb65a' + (i % 2 ? 'ee' : 'bb'), 4);
    rect(-14, -170, 28, 40, '#ffc56fdd', 10);
    for (let i = 0; i < 9; i++) circle(-140 + i * 35, -4, 4, '#ffcf7a');
  });
}

/** the stone Brindavana. rise 0..1 builds it slab by slab from the ground; inner 0..1 glow from within */
export function brindavana(x, y, s, t, {rise = 1, inner = 0, lamps = 0, tulasi = 1} = {}) {
  at(x, y, s, () => {
    const stoneFace = linear(-170, 0, 170, 0, [[0, '#4f4038'], [0.35, '#8e7660'], [0.7, '#a08468'], [1, '#54443a']]);
    // plinth
    poly([[-230, 0], [230, 0], [210, -40], [-210, -40]], '#6b5e54', '#3d3430', 2);
    poly([[-210, -40], [210, -40], [195, -70], [-195, -70]], '#857463', '#3d3430', 2);
    // body slabs (6 courses), each drops in from above with a settle
    const courses = 6;
    for (let i = 0; i < courses; i++) {
      const k = clamp(rise * courses - i);
      if (k <= 0) break;
      const drop = (1 - eo(k)) * -120;
      const y0 = -70 - i * 52 + drop;
      ctx.save(); ctx.globalAlpha *= clamp(k * 3);
      poly([[-170, y0], [170, y0], [170, y0 - 52], [-170, y0 - 52]], stoneFace, '#3d3430', 2);
      stroke([[-170, y0 - 52], [170, y0 - 52]], '#cdb99f', 2);
      // carved panel / niche on the middle courses
      for (const cx of [-118, 118]) rect(cx - 26, y0 - 44, 52, 36, '#00000026', 4); // carved side panels
      ctx.restore();
    }
    // niche glow + carved edge
    if (rise >= 0.66) {
      // arched niche with a small lamp
      shape(p => { p.moveTo(-50, -122); p.lineTo(-50, -232); p.quadraticCurveTo(-50, -286, 0, -292); p.quadraticCurveTo(50, -286, 50, -232); p.lineTo(50, -122); }, '#2a1f1a', '#c4a27a', 4);
      shape(p => { p.moveTo(-38, -122); p.lineTo(-38, -228); p.quadraticCurveTo(-38, -272, 0, -278); p.quadraticCurveTo(38, -272, 38, -228); p.lineTo(38, -122); }, radial(0, -150, 120, [[0, '#7a4a26'], [1, '#2a1f1a']]));
      lamp(0, -128, 0.55, t, 1, 3);
      glow(0, -170, 120, '#ffd58a', 0.6 * inner + 0.15);
    }
    // cap
    const capK = clamp(rise * courses - courses);
    if (rise >= 0.999) {
      poly([[-195, -382], [195, -382], [175, -412], [-175, -412]], '#9c8a76', '#3d3430', 2);
      poly([[-150, -412], [150, -412], [120, -446], [-120, -446]], '#857463', '#3d3430', 2);
      // tulasi pot on top
      if (tulasi > 0.01) {
        poly([[-46, -446], [46, -446], [38, -500], [-38, -500]], '#a58b72', '#3d3430', 2);
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.32;
          stroke([[0, -500], [Math.cos(a) * 60, -500 + Math.sin(a) * 70]], '#3f5a37', 5);
          ell(Math.cos(a) * 62, -500 + Math.sin(a) * 74, 12, 7, '#5f8048', a);
        }
      }
    }
    if (inner > 0.01) {
      glow(0, -240, 460, '#ffcf80', 0.6 * inner);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * inner;
      for (let i = 0; i < 6; i++) stroke([[-170, -70 - i * 52], [170, -70 - i * 52]], '#ffd690', 3);
      ctx.restore();
    }
    if (lamps > 0.01) for (const [lx, ly, ls] of [[-260, 20, 0.7], [-330, 60, 0.8], [260, 20, 0.7], [330, 60, 0.8], [-150, 70, 0.75], [150, 70, 0.75]])
      lamp(lx, ly, ls, t, lamps, lx);
  });
}

// ---------- people ----------
/**
 * A stylised figure, frontal paper-relief style. Feet at (x, y). who: appanna | swamy | devotee.
 * pose: stand | walk | run | sit | kneel.  arms: down | namaskar | bundle | raise | mala | run | reach | lift
 * eyes: open | half | closed | up.  mouth: closed | sing | cry | smile | open.  brow: calm | grief | wonder | worry
 * back: true draws the figure from behind.  look: head tilt (radians, negative = looking up).
 */
export function figure(o) {
  const {who = 'appanna', x, y, s = 1, t = 0, facing = 1, pose = 'stand', arms = 'down', eyes = 'open', mouth = 'closed',
    brow = 'calm', tears = 0, back = false, look = 0, phase = 0, wet = 0, wind = 0, tone = 0, gaze = 0} = o;
  const swamy = who === 'swamy';
  const skin = swamy ? PAL.sSkin : (o.skin || PAL.skin), skinShade = swamy ? PAL.sSkinShade : PAL.skinShade;
  const clothA = swamy ? PAL.saffron : mix(o.cloth || PAL.white, PAL.whiteWet, wet);
  const clothB = swamy ? PAL.saffronDark : mix(o.clothShade || PAL.whiteShade, '#8f8d82', wet);
  const border = swamy ? '#f0b24f' : (o.border || '#d4a24c');
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // contact shadow
  if (!o.noShadow) ell(0, 4, pose === 'sit' ? 130 : 78, 13, '#0a0b1066');
  ctx.scale(facing, 1);
  const cyc = phase * TAU;
  const runK = pose === 'run' ? 1 : pose === 'walk' ? 0.55 : 0;
  const bob = runK ? Math.abs(Math.sin(cyc)) * (pose === 'run' ? 16 : 6) : 0;
  const lean = pose === 'run' ? 0.12 : pose === 'walk' ? 0.03 : 0;
  let hipY = -150;
  if (pose === 'sit') hipY = -62;
  if (pose === 'kneel') hipY = -112;
  ctx.translate(0, -bob);

  // legs
  if (pose === 'sit') {
    // crossed legs (padmasana) as a draped mound
    shape(p => { p.moveTo(-128, -6); p.bezierCurveTo(-140, -60, -60, -78, 0, -70); p.bezierCurveTo(60, -78, 140, -60, 128, -6); p.quadraticCurveTo(0, 12, -128, -6); }, linear(0, -80, 0, 0, [[0, clothA], [1, clothB]]), '#00000033', 2);
    ell(-70, -12, 26, 12, skinShade); ell(70, -12, 26, 12, skinShade);
    stroke([[-120, -8], [0, -2], [120, -8]], border, 5);
  } else if (pose === 'kneel') {
    shape(p => { p.moveTo(-60, -120); p.quadraticCurveTo(-80, -40, -88, -4); p.lineTo(70, -4); p.quadraticCurveTo(64, -60, 56, -122); }, linear(0, -120, 0, 0, [[0, clothA], [1, clothB]]), '#00000033', 2);
    stroke([[-80, -6], [-150, -4]], skinShade, 22); stroke([[60, -6], [-10, -2]], skin, 20);
    stroke([[-84, -6], [66, -6]], border, 5);
  } else {
    const swing = Math.sin(cyc) * (pose === 'run' ? 0.9 : 0.5) * (runK ? 1 : 0);
    const leg = (side, sw, color) => {
      const hx = side * 18, kx = hx + sw * 46, ky = -82 + Math.abs(sw) * 8, ax = hx + sw * 70 - (sw < 0 ? sw * 30 : 0), ay = -8 - Math.max(0, -sw) * 34 * runK;
      stroke([[hx, hipY + 30], [kx, ky], [ax, ay]], color, 22);
      ell(ax + 10, ay + 2, 18, 8, color);
    };
    leg(-1, -swing, skinShade); leg(1, swing, skin);
    // dhoti / robe skirt, swinging with the stride and wind
    const sway = Math.sin(cyc) * 10 * runK + wind * 26 * Math.sin(t * 5);
    const hem = swamy ? -20 : (pose === 'run' ? -64 : -44);
    shape(p => {
      p.moveTo(-58, hipY + 2); p.quadraticCurveTo(-66 - runK * 8, hipY + 60, -76 + sway * 0.5 - wind * 18, hem);
      p.quadraticCurveTo(0 + sway, hem + 12, 74 + sway + wind * 22, hem - 4); p.quadraticCurveTo(62, hipY + 60, 56, hipY);
    }, linear(0, hipY, 0, hem, [[0, clothA], [1, clothB]]), '#00000033', 2);
    stroke([[-74 + sway * 0.5 - wind * 18, hem - 2], [sway, hem + 8], [72 + sway + wind * 22, hem - 6]], border, 6);
    for (let i = -2; i <= 2; i++) stroke([[i * 14, hipY + 10], [i * 20 + sway * 0.6, hem - 4]], '#00000022', 3);
  }

  // upper body (relative to the hips)
  ctx.save(); ctx.translate(0, hipY + 150); ctx.rotate(lean);
  const sh = -238;
  // arms behind the torso first (far arm)
  const armPts = armPose(arms, cyc, runK, swamy);
  const armL = armPts.l, armR = armPts.r;
  if (!(back && (arms === 'namaskar' || arms === 'face' || arms === 'lift'))) stroke([[-46, sh + 8], armL[0], armL[1]], skinShade, 19);
  // torso
  if (swamy) {
    shape(p => { p.moveTo(-60, sh + 6); p.quadraticCurveTo(0, sh - 14, 60, sh + 6); p.bezierCurveTo(68, -200, 62, -170, 62, -146); p.quadraticCurveTo(0, -134, -62, -146); p.bezierCurveTo(-62, -170, -68, -200, -60, sh + 6); }, linear(-60, sh, 60, -140, [[0, PAL.saffronDark], [0.45, PAL.saffronLight], [1, PAL.saffron]]), '#00000040', 2);
    stroke([[-58, sh + 10], [-10, -190], [50, -148]], '#f6a45e', 3);
    // tulasi mala
    ctx.beginPath(); ctx.ellipse(0, sh + 14, 30, 34, 0, 0.15, Math.PI - 0.15); ctx.strokeStyle = '#6a3a1f'; ctx.lineWidth = 6; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]);
  } else if (back) {
    shape(p => { p.moveTo(-58, sh + 6); p.quadraticCurveTo(0, sh - 10, 58, sh + 6); p.bezierCurveTo(64, -200, 58, -170, 58, -146); p.quadraticCurveTo(0, -136, -58, -146); p.bezierCurveTo(-58, -170, -64, -200, -58, sh + 6); }, linear(-60, 0, 60, 0, [[0, skinShade], [0.5, skin], [1, skinShade]]));
    stroke([[0, sh + 4], [0, -150]], skinShade, 4);
    shape(p => { p.moveTo(-60, sh + 4); p.quadraticCurveTo(-20, sh + 2, 10, -170); p.lineTo(58, -150); p.quadraticCurveTo(40, -180, -20, sh - 4); }, mix(clothA, '#ffffff', 0.1), '#00000033', 2); // shoulder cloth
  } else {
    shape(p => { p.moveTo(-58, sh + 6); p.quadraticCurveTo(0, sh - 10, 58, sh + 6); p.bezierCurveTo(64, -200, 58, -170, 58, -146); p.quadraticCurveTo(0, -136, -58, -146); p.bezierCurveTo(-58, -170, -64, -200, -58, sh + 6); }, linear(-60, 0, 60, 0, [[0, skinShade], [0.55, skin], [1, PAL.skinLight]]));
    stroke([[-30, -200], [0, -194], [28, -200]], '#00000022', 3);
    stroke([[-44, sh + 10], [0, -190], [40, -146]], '#f1e9d8', 2.5); // sacred thread
    // angavastram over the left shoulder
    shape(p => { p.moveTo(-60, sh + 2); p.quadraticCurveTo(-30, sh - 6, -8, sh + 10); p.quadraticCurveTo(20, -190, 54, -150); p.lineTo(40, -138); p.quadraticCurveTo(-4, -170, -50, -196); }, mix(clothA, '#ffffff', 0.1), '#00000033', 2);
    stroke([[-8, sh + 10], [20, -190], [54, -150]], border, 4);
  }
  // near arm
  if (back && (arms === 'namaskar' || arms === 'face' || arms === 'lift')) { // hands are in front of him: only the upper arms show
    stroke([[46, sh + 8], [64, sh + 60]], skin, 20); stroke([[-46, sh + 8], [-64, sh + 60]], skinShade, 19);
  } else {
    stroke([[46, sh + 8], armR[0], armR[1]], skin, 20);
    circle(armR[1][0], armR[1][1], 12, skin);
    circle(armL[1][0], armL[1][1], 11, skinShade);
  }
  if (arms === 'namaskar' && !back) { // joined palms
    shape(p => { p.moveTo(-10, -198); p.quadraticCurveTo(0, -250, 4, -258); p.quadraticCurveTo(12, -246, 12, -198); }, skin, skinShade, 2);
  }
  if (arms === 'bundle') { // palm-leaf manuscript bundle in the near hand
    at(armR[1][0] + 6, armR[1][1] - 4, 1, () => {
      rect(-44, -14, 88, 28, '#c9a56a', 6); for (let i = -3; i <= 3; i++) stroke([[-42, i * 3.5], [42, i * 3.5]], '#8e6c3d', 1.2);
      rect(-50, -16, 10, 32, '#5a3a24', 3); rect(40, -16, 10, 32, '#5a3a24', 3); stroke([[0, -16], [0, 16]], '#8a2d22', 3);
    }, -0.2);
  }
  if (arms === 'mala' && swamy) { // staff in the far hand, beads in the near hand
    stroke([[armL[1][0], armL[1][1] - 230], [armL[1][0] + 2, armL[1][1] + 150]], '#6b4a2c', 9);
    for (let i = 0; i < 9; i++) circle(armR[1][0] - 6 + Math.sin(i) * 4, armR[1][1] + 10 + i * 7, 4, '#5b3218');
  }

  // head
  ctx.save(); ctx.translate(0, sh - 6); ctx.rotate(look);
  const hy = -62;
  stroke([[0, 4], [0, -24]], skin, 26);
  if (swamy) { // saffron head cloth falling onto the shoulders
    shape(p => { p.moveTo(-70, 30); p.bezierCurveTo(-82, -60, -64, -128, 0, -132); p.bezierCurveTo(64, -128, 82, -60, 70, 30); p.quadraticCurveTo(52, 14, 44, -20); p.quadraticCurveTo(0, 0, -44, -20); p.quadraticCurveTo(-52, 14, -70, 30); }, linear(-70, -130, 70, 30, [[0, PAL.saffronDark], [0.5, PAL.saffronLight], [1, PAL.saffron]]), '#00000040', 2);
  }
  if (back) {
    ell(0, hy, 46, 54, skinShade); ell(0, hy - 6, 42, 48, skin);
    ell(0, hy - 46, 9, 7, PAL.hair); // tuft (shikha)
    shape(p => { p.moveTo(2, hy - 46); p.quadraticCurveTo(14, hy - 30, 8, hy - 12); p.quadraticCurveTo(0, hy - 30, -2, hy - 44); }, PAL.hair);
    ell(-45, hy, 7, 12, skinShade); ell(45, hy, 7, 12, skinShade);
  } else {
    // ears, face
    ell(-44, hy + 2, 8, 13, skinShade); ell(44, hy + 2, 8, 13, skinShade);
    ell(0, hy, 46, 54, skinShade);
    ell(3, hy - 2, 42, 51, skin);
    if (!swamy) { // shaved crown + tuft
      shape(p => { p.moveTo(-40, hy - 18); p.quadraticCurveTo(0, hy - 70, 40, hy - 18); p.quadraticCurveTo(0, hy - 48, -40, hy - 18); }, '#00000014');
      ell(-30, hy - 46, 9, 7, PAL.hair);
    }
    if (!swamy && o.beard !== false) { // short beard
      shape(p => { p.moveTo(-36, hy + 8); p.quadraticCurveTo(-34, hy + 52, 3, hy + 58); p.quadraticCurveTo(38, hy + 52, 40, hy + 8); p.quadraticCurveTo(28, hy + 34, 3, hy + 36); p.quadraticCurveTo(-24, hy + 34, -36, hy + 8); }, o.beardColor || '#3a3236');
    }
    // namam (urdhva pundra): two white lines, dark centre line, red dot
    stroke([[-6, hy - 22], [-5, hy - 44]], '#f4efe2', 3.5); stroke([[10, hy - 22], [11, hy - 44]], '#f4efe2', 3.5);
    stroke([[2, hy - 24], [2, hy - 46]], '#22181c', 3); circle(2, hy - 20, 3.2, '#b3262c');
    // brows
    const ex = (k) => 3 + k * 17 + gaze * 4;
    const ey = hy - 6;
    for (const k of [-1, 1]) {
      const inner = brow === 'grief' ? -7 : brow === 'worry' ? -4 : brow === 'wonder' ? -5 : 0;
      const outer = brow === 'grief' ? 3 : brow === 'wonder' ? -6 : 0;
      stroke([[ex(k) - k * 9, ey - 12 + inner], [ex(k) + k * 10, ey - 12 + outer]], '#2b2026', 3);
      // eyes
      if (eyes === 'closed' || (eyes === 'open' && (t + rnd(x)) % 4.1 > 3.98)) {
        ctx.beginPath(); ctx.arc(ex(k), ey - 2, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = '#2b2026'; ctx.lineWidth = 3; ctx.stroke();
      } else {
        const open = eyes === 'half' ? 0.55 : 1;
        ell(ex(k), ey, 9, 4.6 * open, '#f3e6d2');
        const py = eyes === 'up' ? -2.6 : 0;
        circle(ex(k) + gaze * 3 + facing * 0, ey + py, 3.1 * (eyes === 'half' ? 0.85 : 1), '#21181e');
        if (eyes === 'half') stroke([[ex(k) - 9, ey - 2], [ex(k) + 9, ey - 2]], skinShade, 3);
      }
    }
    // nose
    stroke([[5, hy - 2], [9, hy + 10], [3, hy + 13]], skinShade, 2.2);
    // mouth
    const my = hy + 25;
    if (mouth === 'sing') ell(3, my, 7 + Math.sin(t * 9) * 1.5, 6 + Math.abs(Math.sin(t * 7.3)) * 4, '#5a2526');
    else if (mouth === 'open') ell(3, my, 8, 9, '#5a2526');
    else if (mouth === 'cry') { shape(p => { p.moveTo(-9, my + 4); p.quadraticCurveTo(3, my - 8, 15, my + 4); p.quadraticCurveTo(3, my + 2, -9, my + 4); }, '#5a2526'); }
    else if (mouth === 'smile') { ctx.beginPath(); ctx.arc(3, my - 6, 11, 0.2 * Math.PI, 0.8 * Math.PI); ctx.strokeStyle = '#6b2e2c'; ctx.lineWidth = 3; ctx.stroke(); }
    else stroke([[-6, my], [3, my + 2], [12, my]], '#6b2e2c', 3);
    // tears
    if (tears > 0.01) {
      ctx.save(); ctx.globalAlpha *= tears;
      for (const k of [-1, 1]) {
        stroke([[ex(k) + k * 2, ey + 6], [ex(k) + k * 4, ey + 30]], '#cfe6f2aa', 3);
        const life = (t * 0.9 + (k > 0 ? 0.5 : 0)) % 1;
        ell(ex(k) + k * 4, ey + 8 + life * 44, 3, 4.5, '#e6f4fb');
      }
      ctx.restore();
    }
  }
  ctx.restore(); // head
  ctx.restore(); // upper body
  ctx.restore();
}
function armPose(arms, cyc, runK, swamy) {
  const sh = -230;
  switch (arms) {
    case 'namaskar': return {l: [[-40, -196], [-6, -214]], r: [[40, -196], [8, -214]]};
    case 'bundle': return {l: [[-62, -180], [-64, -128]], r: [[64, -186], [52, -168]]};
    case 'raise': return {l: [[-92, -250], [-128, -318]], r: [[92, -250], [130, -318]]};
    case 'lift': return {l: [[-70, -200], [-60, -262]], r: [[70, -200], [62, -262]]}; // palms lifted, open
    case 'reach': return {l: [[-62, -180], [-64, -128]], r: [[100, -228], [160, -250]]};
    case 'mala': return {l: [[-78, -190], [-88, -150]], r: [[58, -180], [22, -170]]};
    case 'lap': return {l: [[-62, -180], [-36, -150]], r: [[62, -180], [36, -150]]};
    case 'run': {
      const a = Math.sin(cyc) * 0.9;
      return {l: [[-50 + a * 40, -180], [-36 + a * 70, -150 - Math.abs(a) * 30]], r: [[50 - a * 40, -180], [36 - a * 70, -150 - Math.abs(a) * 30]]};
    }
    case 'face': return {l: [[-60, -196], [-20, -276]], r: [[60, -196], [24, -276]]}; // hands to the face
    default: {
      const a = Math.sin(cyc) * 0.45 * runK;
      return {l: [[-62 + a * 20, -182], [-64 + a * 40, -132]], r: [[62 - a * 20, -182], [64 - a * 40, -132]]};
    }
  }
}

/** a seated background devotee (small, simple, back or front) */
export function devotee(x, y, s, t, seed = 0, back = true) {
  const palette = [['#efe6d2', '#c9bea6'], ['#8a3b45', '#5e2630'], ['#e0b25d', '#a77c33'], ['#d9cfc0', '#a99c8a']][seed % 4];
  figure({who: 'devotee', x, y, s, t: t + seed, pose: 'sit', arms: 'namaskar', back, cloth: palette[0], clothShade: palette[1],
    skin: ['#a8714e', '#b88160', '#9a6648', '#c08a66'][seed % 4], beard: seed % 2 === 0, eyes: 'closed', mouth: seed % 3 ? 'sing' : 'closed', noShadow: false});
}

// ---------- hymn and light ----------
const SYL = ['श्री', 'पू', 'र्ण', 'बो', 'ध', 'गु', 'रु', 'ती', 'र्थ', 'ॐ'];
/** glowing sung syllables drifting up from (x, y). a 0..1 overall, fade 0..1 flicker-out */
export function syllables(t, x, y, a = 1, {spread = 120, rise = 260, count = 9, fade = 0, seed = 0} = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < count; i++) {
    const life = (t * 0.45 + rnd(i + seed)) % 1;
    const px = x + (rnd(i + 7 + seed) - 0.5) * spread + Math.sin(t * 1.3 + i) * 18;
    const py = y - life * rise;
    let al = a * Math.sin(life * Math.PI);
    if (fade > 0) al *= clamp(1 - fade * 1.6 + 0.6 * Math.sin(t * 23 + i * 5) * fade);
    if (al <= 0.01) continue;
    const size = 30 + rnd(i + 3) * 18;
    ctx.globalAlpha = al;
    ctx.font = `700 ${size}px "Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", serif`;
    ctx.shadowColor = '#ffbf5e'; ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffe0a0';
    ctx.fillText(SYL[(i + seed) % SYL.length], px, py);
  }
  ctx.restore();
}
/** god rays from a point (light breaking through the clouds) */
export function rays(x, y, len, a, t, spread = 0.9, n = 9, dir = Math.PI / 2) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const ang = dir + (i / (n - 1) - 0.5) * spread + Math.sin(t * 0.4 + i) * 0.02;
    const w = 0.03 + rnd(i) * 0.05;
    ctx.globalAlpha = a * (0.10 + rnd(i + 4) * 0.12);
    ctx.fillStyle = linear(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len, [[0, '#ffe1a0'], [1, '#ffe1a000']]);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang - w) * len, y + Math.sin(ang - w) * len);
    ctx.lineTo(x + Math.cos(ang + w) * len, y + Math.sin(ang + w) * len);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
/** expanding rings of light (the voice) */
export function rings(x, y, t, a, {period = 1.1, maxR = 560, count = 4} = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const life = ((t / period) + i / count) % 1;
    ctx.globalAlpha = a * (1 - life) * 0.55;
    ctx.beginPath(); ctx.ellipse(x, y, 40 + life * maxR, (40 + life * maxR) * 0.82, 0, 0, TAU);
    ctx.lineWidth = 3 + (1 - life) * 8; ctx.strokeStyle = '#ffd18a'; ctx.stroke();
  }
  ctx.restore();
}
/** floating dust / embers in warm light */
export function motes(t, cx, cy, r, a = 1, n = 40, seed = 0) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const life = (t * 0.12 + rnd(i + seed)) % 1;
    const px = cx + (rnd(i + 3 + seed) - 0.5) * r * 2 + Math.sin(t * 0.7 + i) * 20;
    const py = cy + r - life * r * 2;
    ctx.globalAlpha = a * Math.sin(life * Math.PI) * 0.7;
    circle(px, py, 1.5 + rnd(i + 9) * 3, '#ffd9a0');
  }
  ctx.restore();
}

// ---------- finish ----------
/** vignette + paper grain + optional colour temperature wash */
export function finish(t, {vignette = 1, warm = 0, cool = 0} = {}) {
  ctx.save();
  if (cool > 0.01) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = cool; fill('#2a5a8a'); ctx.globalCompositeOperation = 'source-over'; }
  if (warm > 0.01) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = warm; fill('#ff9c3a'); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = vignette;
  const g = ctx.createRadialGradient(540, 900, 480, 540, 900, 1250);
  g.addColorStop(0, '#05080d00'); g.addColorStop(1, '#05080dd0');
  ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 900; i++) {
    const x = rnd(i + 300 + Math.floor(t * 12) * 7) * W, y = rnd(i + 1217) * H;
    ctx.fillStyle = i % 3 === 0 ? '#f8d9a70f' : '#07163018';
    ctx.fillRect(x, y, 1 + rnd(i) * 3, 1 + rnd(i + 1) * 2);
  }
  ctx.restore();
}
