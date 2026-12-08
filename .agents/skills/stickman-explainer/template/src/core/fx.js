// Finishing: the things that make a flat 2D frame look "produced". All cheap: the big layers are painted ONCE
// into offscreen canvases and then just stamped each frame.
//   vignette()            darkened corners (screen space, after the world)
//   grain(t)              faint film grain (screen space)
//   keyLight(x, y, r, a)  warm light pool (screen space; additive)
//   shadow(x, y, w, a)    soft contact shadow under anything standing on a floor (world space)
//   metal(x0, y0, x1, y1, tone)  a brushed-metal gradient fill to use instead of a flat grey
//   addGlow(x, y, r, color, a)   additive glow (fire, sparks, hot metal)
//   blurred(w, h, paint, px)     paint something once, blur it once (depth of field for backgrounds)
import { ctx, W, H, clamp, rnd } from './lib.js';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let VIG = null, GR = null;

export function vignette(strength = 0.62) {
  if (!VIG) {
    VIG = mk(W, H); const g = VIG.getContext('2d');
    const rg = g.createRadialGradient(W / 2, H * 0.46, H * 0.22, W / 2, H * 0.5, H * 0.78);
    rg.addColorStop(0, 'rgba(8,6,18,0)'); rg.addColorStop(0.55, 'rgba(8,6,18,0.18)'); rg.addColorStop(1, 'rgba(8,6,18,1)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = strength; ctx.drawImage(VIG, 0, 0); ctx.restore();
}

export function grain(t, a = 0.05) {
  if (!GR) {
    GR = [0, 1, 2, 3].map((k) => { const c = mk(270, 480), g = c.getContext('2d'), im = g.createImageData(270, 480);
      for (let i = 0; i < im.data.length; i += 4) { const v = Math.floor(rnd(i * 0.37 + k * 911) * 255); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); return c; });
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay'; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(GR[Math.floor(t * 12) % 4], 0, 0, W, H); ctx.restore();
}

export function keyLight(x, y, r, a = 0.25, color = '255,214,150') {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}

export function addGlow(x, y, r, color = '255,170,60', a = 0.8) {
  if (a <= 0.001 || r <= 1) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${clamp(a)})`); g.addColorStop(0.4, `rgba(${color},${clamp(a) * 0.35})`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}

export function shadow(x, y, w, a = 0.35) {
  if (w <= 1) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
  g.addColorStop(0, `rgba(10,8,20,${a})`); g.addColorStop(0.6, `rgba(10,8,20,${a * 0.5})`); g.addColorStop(1, 'rgba(10,8,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

const TONES = { steel: ['#7C8596', '#C9D0DC', '#EEF2F7', '#A9B2C1', '#6E7787'], dark: ['#2A2E37', '#4A5160', '#6A7283', '#3D434F', '#23262D'],
  iron: ['#5B606B', '#8E95A3', '#B7BEC9', '#7F8693', '#555A64'], gold: ['#A8741A', '#E4B44A', '#FFE29A', '#D9A43A', '#94650F'],
  copper: ['#8A4A24', '#C7773F', '#F0B07A', '#B8683A', '#7A3F1D'], red: ['#9E1F28', '#D8343F', '#FF7A7F', '#C42A35', '#8A1A22'],
  alu: ['#7E8691', '#B9C0CA', '#DCE1E7', '#A7AFBA', '#747C87'] };
/** a cut face (cross-section): light metal with diagonal hatching, like a technical cutaway drawing. Path = rect (x, y, w, h). */
export function hatch(x, y, w, h, o = {}) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fillStyle = o.fill || '#C9CFD8'; ctx.fill(); ctx.clip();
  ctx.strokeStyle = o.line || 'rgba(90,98,112,0.75)'; ctx.lineWidth = o.lw || 3; ctx.beginPath();
  const st = o.step || 16; for (let k = -h; k < w + h; k += st) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); } ctx.stroke();
  ctx.restore(); const ink = o.ink ?? 6; if (ink > 0) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.strokeStyle = '#1D1E24'; ctx.lineWidth = ink; ctx.stroke(); }
}
/** a horizontal brushed-metal gradient across x0..x1 (vertical if the box is wider than tall and o.vertical) */
export function metal(x0, y0, x1, y1, tone = 'steel', vertical = false) {
  const s = TONES[tone] || TONES.steel, g = vertical ? ctx.createLinearGradient(x0, y0, x0, y1) : ctx.createLinearGradient(x0, y0, x1, y0);
  g.addColorStop(0, s[0]); g.addColorStop(0.22, s[1]); g.addColorStop(0.38, s[2]); g.addColorStop(0.62, s[3]); g.addColorStop(1, s[4]); return g;
}

/** paint once (paint(g) on a w x h canvas), blur once: returns the canvas. For out-of-focus backgrounds. */
export function blurred(w, h, paint, px = 5) {
  const a = mk(w, h); paint(a.getContext('2d'));
  if (!px) return a;
  const b = mk(w, h), g = b.getContext('2d'); g.filter = `blur(${px}px)`; g.drawImage(a, 0, 0); return b;
}
