// Engine basics: canvas, palette, math, drawing primitives. Every kit function draws on the shared `ctx` (set once by main.js).
export const W = 1080, H = 1920, FPS = 30;
export let ctx = null;
export function setCtx(c) { ctx = c; }

// One palette for the whole channel. Flat colours + one darker shade each, ink outlines.
export const C = {
  ink: '#1D1E24', white: '#FFFFFF', head: '#F3F3F6', headShade: '#D9DBE3', blush: '#F6A9A9',
  orange: '#F28C28', orangeDark: '#D16F12', teal: '#22A89A', tealDark: '#17857A', yellow: '#FFD23F', yellowDark: '#E3B21C',
  red: '#E5484D', redDark: '#BF2F35', blue: '#3D8BFD', blueDark: '#2A6CD1', green: '#4CB963', greenDark: '#36964B',
  purple: '#8B6CEF', purpleDark: '#6C4FD0', pink: '#F27BA8', brown: '#A0704C', grey: '#9AA0AE', greyLight: '#E7E9EF',
  sky: '#9FD6F2', skyLight: '#D8F0FB', sand: '#E2B07A', sandDark: '#C98F55', paper: '#FBF6EC', paperLine: '#EBDFC8',
  night: '#1B2340', nightLight: '#2E3A66', board: '#20302C', boardLine: '#2E4440',
};
export const OUT = 7;                                // outline width at scale 1

// ---------- math ----------
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / ((b - a) || 1e-6));
export const eo = (t) => 1 - Math.pow(1 - t, 3);
export const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const eob = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const TAU = Math.PI * 2;
/** pop-in scale for something that appears at time `at` (0 before, overshoot to 1 over `dur`) */
export const pop = (lt, at = 0, dur = 0.3) => (lt < at ? 0 : eob(seg(lt, at, at + dur)));
/** 0→1 ease between a and b */
export const ease = (lt, a, b) => eio(seg(lt, a, b));

// ---------- primitives ----------
export function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function circle(x, y, r, fill, stroke, lw = OUT) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
export function ell(x, y, rx, ry, fill, rot = 0, stroke, lw = OUT) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
export function line(pts, color, w) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
/** fill + ink outline for the current path */
export function fo(fill, lw = OUT, stroke = C.ink) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); } }
export function fillAll(color) { ctx.fillStyle = color; ctx.fillRect(-400, -400, W + 800, H + 800); }
/** the channels, picked by script.json "lang": Tamil videos go to "What's In - Tamil", English ones to "How is this".
 *  name: the last word glows cyan; tag: the orange pill ('' = none); logo: the round logo (wall banner, name tag, cover). */
export const CHANNELS = {
  ta: { name: "What's In", tag: 'தமிழ்', logo: 'assets/logo.png' },
  en: { name: 'How is this', tag: '', logo: 'assets/logo-en.png' },
};
/** the channel's brand, set once in main.js from CHANNELS[lang]; script.json "brand": { "name", "tag", "logo" } overrides. */
export const BRAND = { logo: null, ...CHANNELS.ta, ink: '#06222A', cyan: '#5FE6F5', tagFill: '#FFB547' };
/** the font stack: Latin in Inter, Tamil (and any glyph Inter lacks) in Noto Sans Tamil */
export const font = (size, weight = 900) => `${weight} ${size}px Inter, NotoTamil, sans-serif`;
/** outlined bold text, centred at x, y; shrinks to fit maxW */
export function bigText(text, x, y, size, fill = C.white, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(o.sc ?? 1, o.sc ?? 1);
  ctx.font = font(size); const w = ctx.measureText(text).width, fit = o.maxW ? Math.min(1, o.maxW / w) : 1; ctx.scale(fit, fit);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (o.outline !== false) { ctx.lineWidth = size * 0.2; ctx.strokeStyle = o.stroke || C.ink; ctx.strokeText(text, 0, 0); }
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
  ctx.restore();
}
/** plain text (no outline), returns its width */
export function text(t, x, y, size, color = C.ink, align = 'center', weight = 900) {
  ctx.font = font(size, weight); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); return ctx.measureText(t).width;
}

// ---------- camera (world mode) ----------
/** where the camera looks this frame: centre (x, y) in world units and zoom z (1 = world px = screen px). main.js sets it. */
export const CAM = { x: 540, y: 960, z: 1 };
/**
 * One continuous camera move for the whole video (no cuts): keys = [[t, x, y, z, move], ...] sorted by t.
 * At time t the camera starts gliding to (x, y, z) and arrives `move` seconds later (default 1.2, eased in and out);
 * between moves it holds with a slow drift so the frame never freezes. Returns cam(t) -> { x, y, z }.
 */
export function camPath(keys, drift = 0.012) {
  const K = keys.map(([t, x, y, z, m]) => ({ t, x, y, z, m: m ?? 1.2 }));
  return (t) => {
    let p = { x: K[0].x, y: K[0].y, z: K[0].z };
    for (let i = 1; i < K.length; i++) { const k = K[i]; if (t < k.t) break; const e = eio(clamp((t - k.t) / k.m));
      p = { x: lerp(p.x, k.x, e), y: lerp(p.y, k.y, e), z: p.z * Math.pow(k.z / p.z, e) }; }
    return { x: p.x + Math.sin(t * 0.37) * 6, y: p.y + Math.cos(t * 0.29) * 5, z: p.z * (1 + drift * Math.sin(t * 0.21)) };
  };
}
/** draw in a parallax layer: f = 1 moves with the world, 0 is glued to the screen, 0.5 = halfway (far background) */
export function layer(f, fn) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2, H / 2); const z = Math.pow(CAM.z, f); ctx.scale(z, z);
  ctx.translate(-lerp(W / 2, CAM.x, f), -lerp(H / 2, CAM.y, f)); fn(); ctx.restore();
}
