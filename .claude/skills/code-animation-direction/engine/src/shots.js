// The project's shot list: one shot per 5 s slot (anim.py writes slots.json and data/lines.json).
// Each shot draws at shot-local time lt; the real cut is 1-4.6 s, so the key change happens in the first ~3 s.
// Grammar: write one shared set function per location, a linear camera() per shot and layer() parallax for depth.
// Replace the EXAMPLE shot; keep buildShots() as is.
import {ctx, clamp, lerp, seg, eo, eio, rnd, circle, ell} from './core/lib.js';
import {L} from './core/timing.js';
import * as A from './art.js';
import * as K from './core/kit.js';
import {CAST} from './cast.js';      // beats.json -> cast (written by anim.py)
import {SLOT_IDS} from './slots.js'; // shot ids in slot order (written by anim.py)
const {figure, river, rain, stormSky, camera, layer, glow, lamp, finish} = A;

const SHOTS = {};
const shot = (id, fn) => (SHOTS[id] = fn);

// EXAMPLE: a figure on a riverbank at dusk, a slow push-in, the lamp coming on at 1.0 s.
shot('S01', (lt, t) => {
  const cam = camera(lt, [540, 980, 1.0], [540, 940, 1.3], 4.0, 0);      // ~0.3 zoom over the whole shot
  layer(cam, 0.1, () => stormSky(t, {glowAt: [720, 560, 420], warm: 0.6}));
  layer(cam, 0.8, () => river(t, 640, 1180, {rage: 0.2, calm: 0.6, goldX: 720, goldA: 0.5}));
  layer(cam, 1, () => {
    A.bank(1190, A.PAL.mud, '#6b5440', 3, 18);
    lamp(760, 1290, 0.9, t, eo(seg(lt, 1.0, 1.4)));
    figure({who: 'appanna', x: 540, y: 1330, s: 1.5, t, back: true, arms: 'namaskar'});
  });
  rain(t, 0.4);
  finish(t, {cool: 0.08});
});

function todo(id) {
  return () => { A.fill('#203040'); ctx.fillStyle = '#fff'; ctx.font = '900 120px Inter'; ctx.textAlign = 'center'; ctx.fillText(id, 540, 900); };
}

export function buildShots() {
  return {
    shots: SLOT_IDS.map((id, i) => ({id, at: L(i), zoom: 0, draw(lt) { ctx.save(); (SHOTS[id] || todo(id))(Math.max(0, lt), Math.max(0, lt)); ctx.restore(); }})),
    cues: [],
  };
}
