// Boot: fonts → script + timing → captions → shots. Then draw(t) renders film time t (pure function of t).
// window.OP is the API tools/capture.mjs drives: ready, bootError, duration(), draw(t), frame(t, q), cues(), shots().
import { W, H, setCtx, ctx, clamp, eo, eio, BRAND, CAM } from './core/lib.js';
import { buildPills, drawPills } from './core/ui.js';
import { vignette, grain } from './core/fx.js';
import { T, loadTiming } from './core/timing.js';
import { buildCaptions, drawCaption, captionList } from './core/captions.js';
import { buildShots } from './shots.js';

const cv = document.getElementById('cv');
setCtx(cv.getContext('2d'));
const OP = (window.OP = { ready: false });

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const S = OP._shots; let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], end = i < S.length - 1 ? S[i + 1].at : T.dur, d = end - sh.at, lt = t - sh.at;
  if (sh.camAt) {
    // WORLD mode: one continuous scene, the camera glides (no cuts). bg(t) paints its own parallax layers,
    // draw() paints the world in world units, post(t) finishes (default: vignette + grain), ui() is screen-space text.
    const c = sh.camAt(t); CAM.x = c.x; CAM.y = c.y; CAM.z = c.z;
    if (sh.bg) sh.bg(t);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
    sh.draw(lt, d, t);
    ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (sh.post) sh.post(t); else { vignette(); grain(t); }
    if (sh.ui) { ctx.save(); sh.ui(lt, d, t); ctx.restore(); }
  } else {
    CAM.x = W / 2; CAM.y = H / 2; CAM.z = 1;
    // camera: punch-in on the cut + a slow push across the shot ("camera always moving")
    const punch = 1 + 0.06 * (1 - eo(clamp(lt / 0.25)));
    const drift = 1 + (sh.zoom ?? 0.06) * eio(clamp(lt / d));
    const [cx, cy] = sh.cam || [540, 900];
    ctx.save(); ctx.translate(cx, cy); ctx.scale(punch * drift, punch * drift); ctx.translate(-cx, -cy);
    sh.draw(lt, d, t);
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
  drawPills(t);

  // fade from / to black on the first and last 0.25 s
  const fade = Math.min(clamp(t / 0.25), clamp((T.dur - t) / 0.35));
  if (fade < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - fade; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (!window.OP?.noCaptions) drawCaption(t);                 // thumbnails grab frames without subtitles
}

(async () => {
  try {
    await Promise.all([document.fonts.load('900 100px Inter'), document.fonts.load('900 100px NotoTamil', 'தமிழ்')]);
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    // channel brand: logo on the host's chest + the name tag in intro / outro
    const b = script.brand || {}; if (b.name) BRAND.name = b.name; BRAND.tag = b.tag != null ? b.tag : (script.lang === 'ta' ? 'தமிழ்' : '');   // English channel: no tag pill
    try { const img = new Image(); img.src = b.logo || 'assets/logo.png'; await img.decode(); BRAND.logo = img; } catch { BRAND.logo = null; }
    await loadTiming();
    buildCaptions(script); buildPills(script);
    const { shots, cues, steps } = buildShots(script);
    shots.sort((a, b) => a.at - b.at); if (steps) shots.steps = steps;
    OP._shots = shots; OP.script = script;
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => { const L = shots.steps || shots; return L.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +(i < L.length - 1 ? L[i + 1].at : T.dur).toFixed(3), note: s.note || '' })); };
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.words.map((w) => (w.hi ? '*' : '') + w.txt).join(' ') }));
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.ready = true;
    // preview mode (not capture): play in real time, ?t=12.3 to hold a frame
    const q = new URLSearchParams(location.search);
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null;
        const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t0 == null ? 0 : t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String(e && e.stack || e); console.error(e); }
})();
