# Engine + kit manual

Everything is 1080x1920 canvas drawing, a pure function of film time `t`. Never use `Math.random()` or `Date.now()` in a
shot (frames must render the same every time): use `rnd(i)` and `t`.

## Files in a project
| file | what | you edit? |
|---|---|---|
| `script.json` | lang, voice (+ tts, sarvam_model), captions, lines (+ part, pill, pillAt, picture, beat, gap), cta, labels, sources | yes, every video |
| `src/shots.js` | the world (background, floor), the topic's props, key moments, camera path, host acting, callouts, cues | yes, every video |
| `src/core/fx.js` | finishing: vignette, grain, keyLight, addGlow, shadow, metal, hatch, blurred | add reusable pieces only |
| `src/core/ui.js` | step pills, callouts, chips (screen-sized text in the world) | rarely |
| `src/core/host.js` | the host character (`HOST` = his look) | never per video |
| `src/core/kit.js` | icons, gags, FX, extras, buttons (+ the older cut-mode scenes) | add reusable pieces only |
| `src/core/{lib,timing,captions}.js`, `src/main.js`, `tools/*` | engine | no |
| `assets/logo.png` / `logo-en.png` | channel logos: What's In - Tamil (= `YT_VIDEOS/brand/icon_whatsin.jpeg`) / How is this (cover badge only; never drawn in the video) | no |

## script.json
```json
{ "title": "பைக் எப்படி ஓடுது?", "lang": "ta", "topic": "...", "icon": "gear",
  "tts": "sarvam", "voice": "aparna_en_edtech", "sarvam_model": "bulbul:v4-flash",
  "speed": 1.0, "lead": 0.45, "outro": 1.6, "gap": 0.3, "music": "bed", "captions": "off",
  "subscribeLabel": "சப்ஸ்கிரைப்", "subscribedLabel": "சப்ஸ்கிரைப்டு", "sources": ["..."],
  "lines": [
    { "part": "hook",  "text": "இந்த வெடி, எல்லா பைக்லயும் இருக்கு!", "beat": 1.6 },
    { "part": "build", "text": "ஆனா அந்த பவர் எல்லாம், சுத்தி வேஸ்ட்டா போகுது.", "pill": ["x", "பவர் வேஸ்ட்"] },
    { "part": "build", "text": "சோ, ... இது சிலிண்டர்.", "pill": ["ok", "சிலிண்டர்"] },
    { "part": "end",   "text": "இது மாதிரி இன்னும் நிறைய பாக்க, சப்ஸ்கிரைப் பண்ணுங்க!", "cta": { "subscribe": 5 } } ] }
```
- `part`: `hook` (line 0) → `build` lines → `end` lines. (Older `intro` / `explain` / `like` / `outro` parts still work in
  cut mode but are not used in this style.)
- `pill`: `["x", text]` red ✗ problem · `["ok", text]` green ✓ fix · `["dot", text]` orange ● idea. Shows at the line
  start (or `"pillAt": wordIndex`), stays until the next pill or 4 s after its line. 1-3 words.
- `beat`: seconds of silence after the line (the voice stops; a big moment plays). `Bt(i)` gives `{ s, e }`.
- Subtitles: **on for English, off for Tamil** (by `lang`). `captions: "off"` turns them off in English too. Lines are
  chunked automatically (2-3 words, never across `, . ? !`, a lone "So," joins the next words, commas / full stops
  dropped, the yellow word = the longest that is not a small word); `"caps": "FOR *MORE | *VIDEOS LIKE THIS"` on a line
  sets them by hand (`|` = next caption, `*` = the yellow word). On the cta line they sit at `CAP.yCta` (1330) above the
  subscribe button. `capture.mjs check` lists every caption with its time: read the list.
- `brand`: picked by `lang` from `CHANNELS` (lib.js): Tamil `{ "name": "What's In", "tag": "தமிழ்", "logo": "assets/logo.png" }`,
  English `{ "name": "How is this", "tag": "", "logo": "assets/logo-en.png" }`. A `brand` object in script.json overrides
  any field. The last word of the name glows cyan. The host has no chest badge.
- `cta.subscribe`: word index of சப்ஸ்கிரைப் / "subscribe" in the last line (the button is tapped there). **Not used in
  new videos**: they end on the working result with no subscribe line or button, so drop the template's last line, its
  `cta`, the labels and the `subscribeBtn` call in `shots.js` `ui()` (which reads line 31 by number).
- `music`: `bed` (light, default) · `tension` · `none` · `audio/file.mp3` (user's royalty-free track).
- `text`: no dashes / hyphens and no "..."; commas and full stops where the speaker should pause.

## Timing helpers (`src/core/timing.js`)
`L(i)` line start · `Le(i)` line end · `Bt(i)` the beat after line i (`{ s, e }`; s = e = Le(i) if none) · `Wn(n, i)`
start of word n of line i (negative = from the end) · `Wd('word', i)` first word starting with that prefix (English only;
Tamil takes suffixes, so use `Wn`) · `T.dur` total length.
**Sarvam word times are estimated inside a line** (~0.15 s): put the big moments on `Bt(i).s`, `L(i)` or `Le(i)`; use
`Wn` for appearances (a part popping on its name), where 0.15 s does not matter.

## World mode (one continuous shot)
`buildShots(script)` returns `{ shots: [shot], cues, steps }` with ONE shot:
```js
const shot = { id: 'WORLD', at: 0, note: '...', camAt, bg: background,
  draw(lt, d, t) { /* the world, in world units */ },
  ui(lt, d, t)   { /* screen space: the subscribe button */ } };
```
main.js each frame: `CAM = camAt(t)` → `bg(t)` (screen-space backdrop with parallax layers) → world transform → `draw`
→ `post(t)` (default: `vignette(); grain(t)`) → `ui` → the step pills → fades. `steps` (one per line) is what
`capture.mjs check` lists.

**Camera** `camPath([[t, x, y, zoom, moveSeconds], ...], drift)`: from each key's time it glides (ease in-out, over
`moveSeconds`, default 1.2) to that point; zoom is interpolated geometrically; a tiny handheld drift is added. `(x, y)` is
the world point at the screen centre; at zoom z the view is 1080/z wide and 1920/z tall. One key per line (plus extras
for a blast pull-back or a follow); keep moves 0.8-2.2 s. Add an offset for a follow (`c.x += bikeOff(t)`).
- Frame the subject big: the object being built should fill ~60-80 % of the width. Keep the host inside x 140-940 on
  screen when he matters (screen x = 540 + (worldX - cam.x) * z).
- Top 150 px: pills + phone UI. Bottom ~300 px: Shorts title / buttons, so the floor can live there.

**Parallax** `layer(f, fn)`: draws `fn` with the camera applied at strength `f` (0 = fixed to the screen, 1 = the world).
The template paints the whole back wall once (`F.blurred(w, h, paint, 4)`, depth of field) and stamps it at f 0.45.

**The world fits the topic.** `buildDecor()` is the one place to change: paint the setting where the topic really lives
(workshop / garage for engines, kitchen, bathroom, lab bench, street, sky or space, field, living room), 6-10 props
that belong there, a light source (window, lamp) for the warm key light, kept dimmer and softer than the subject.
The floor stays. **No channel banner or logo in the world** (the user removed it; there is no `buildPoster()`); keep
the top centre of the wall calm for the pills. Check it on a contact sheet: the subject must still be the brightest, sharpest thing.

**Shake** `K.shake(t, at, dur, amp)` at the top of `draw` (world space) for blasts and slams.

## Finishing (`import * as F from './core/fx.js'`)
`F.shadow(x, y, w, a)` soft contact shadow on the floor (under every standing thing) · `F.metal(x0, y0, x1, y1, tone,
vertical)` brushed-metal gradient (tones `steel dark iron alu gold copper red`), use it as a fill instead of flat grey ·
`F.hatch(x, y, w, h, { fill, line, step, ink })` a cut face, hatched like a technical cutaway (walls of a sectioned part) ·
`F.addGlow(x, y, r, '255,170,60', a)` additive glow (fire, sparks, hot metal, lamps) · `F.keyLight(x, y, r, a)` warm light
pool · `F.blurred(w, h, paint, px)` paint once, blur once · `F.vignette(s)` / `F.grain(t, a)` (main.js adds them).

## On-screen text (`import { callout, chip } from './core/ui.js'`)
- **Pills** come from script.json (`pill`); main.js draws them at the top centre.
- `callout(text, x, y, p, { dx, dy, color, size, a })`: a dot on the part at world (x, y) and a leader line to a label
  (dx, dy) screen px away. Constant size on screen at any zoom; flips to the other side automatically if the label would
  leave the screen. `p` 0..1 appears (dot → line → label, over ~0.7 s: `seg(t, at, at + 0.7)`), `a` fades. Name parts with
  it on their word; 1-2 at a time.
- `chip(text, x, y, sc, { on, color, fg, size })`: a small world-anchored tag (step numbers "1 இழு", a "?" on a
  problem, a sound word "பொட்...").

## The topic's object (the heart of shots.js)
Write it once as a function with one option per part, drawn in the same place all video:
`engine({ t, py, th, stand, head, plate, rod, crank, intake, inOn, vIn, exhaust, exOn, vEx, plug, fins, heat, bulge,
cracks, sprocket, hl, fill, s, at })`. Each option is 0..1 (`seg(t, a, b)` to animate a part in on its word) so every
step is the same object with one more part on. Contents that change (cracker, mist, fire, fumes) go through a `fill`
callback clipped to the chamber. Cut-away look: hatched cut walls, a lit bore gradient, cast-metal case with bolts,
metal gradients on moving parts, glow on fire.
Motion that must stay continuous (a crank angle) is integrated once into a table (the template's `RUN`) so speeding
up or slowing down never jumps.

## Host `K.host({...})`
`{ x, y, h, dir, pose, mood, talk, t, look, walk, hold, holdL, mirror, sit, jump, squash, rot, soot, feet, hands, lean }`
- In this style he is a character: `talk: 0` (the narrator is a voice-over), h ~700 standing beside the machine.
- poses: `idle wave point pointUp present cheer thumbs thumbs2 think shrug hips ears scared push carry run facepalm
  tired dance`. `mirror: true` swaps arms; `dir` turns face/cap (and sets knee direction).
- moods: `smile happy wow think wink sad sure scared dizzy laugh`.
- acting: `hold` / `holdL` (x, y) => draw a prop in a hand · `sit` (o.y = seat) · `jump` px · `squash` · `rot` radians ·
  `soot` 0..1 · `walk: t * 13` with `pose: 'run'` while moving.
- **IK**: `feet: [[x, y], [x, y]]` puts his feet on targets (pedals, foot pegs); `hands: [[x, y] | null, [x, y] | null]`
  puts his hands on targets (handlebar, a hot engine, a valve); `lean` (radians) tips his upper body about the hip (riding).
  Targets are world coordinates. `K.ik2(ax, ay, bx, by, l1, l2, bend)` is exported for props.
- Walk him with a keyframe list (`hostWalk = [[t, x, seconds], ...]`) and give every line its acting in `drawHost`.
- Gags: `dizzy: true` (stars orbit over his cap) · `sweat: true` (a drop slides down beside his head) · soot ·
  knocked back (`rot`, `jump`) · `K.boom` next to him. **Always the flags**: host() draws them after his body, so they are
  never hidden and follow his jumps. `K.dizzy` / `K.sweat` are only for props or other characters (drawn where you call
  them: a call before `host()` ends up behind him).
- **Keep his action in view**: for any gag where he handles something (a match at a valve, a spanner, a hose), walk him
  to the SIDE of the target (`hostWalk`) and reach with `hands: [null, target]` + `hold`, so arm, prop and effect show
  beside his body. Check the gag frame by frame.

## Kit (`import * as K from './core/kit.js'`)
**FX**: `boom(x, y, p, { r, word, size })` comic explosion (p over ~0.7 s) · `smoke(x, y, p, { n, r, spread, rise })` ·
`spark(x1, y1, x2, y2, t, { r })` · `speedLines(x, y, dir, p, { n, len, gap, color })` · `arrow(x1, y1, x2, y2, p, { color,
w, bend })` draws itself · `wave(...)` · `particles(...)` · `glow(...)` · `burst(...)` · `tap(x, y, p)` finger tap ring ·
`subscribeBtn(x, y, sc, press, done, { label, done })`.
**Icons** `K.icon(name, x, y, s, { t, p, level, on, label, rot })` ~200 px at s = 1: sun moon earth cloud rain drop fire
bulb heart brain clock coin money phone book rocket tree atom gear star house car battery bolt apple eye thermometer
virus molecule plane wifi lock question exclaim check cross (no `hand`; draw a finger as a white circle).
**Extras** `K.person({ who, x, y, h, pose, mood, t })`: `friend kid gran boss scientist pal` (never dressed like the host).
**Text**: `label`, `factCard`, `speech`, `thought`, `list`, `wrap` (rarely needed in this style: prefer pills + callouts).
**Backgrounds** for cut mode: `bgStage bgPaper bgBoard bgSpace bgSky bgRoom bgSplit`. In world mode paint your own world.

**New pieces**: one-off props go at the top of shots.js (`cracker`, `pipe`, `engine`, `bicycle`, `bikeBody`); reusable ones
in kit.js / fx.js. Look: ink outline (`fo(fill)`, 5-8 px), gradients on metal and glossy surfaces, a highlight streak,
a contact shadow, glow where it is hot or bright.

## Sound (a main part of the video, not decoration)
`cue(t, type, { gain, dur, pan, r0, r1 })` → `tools/sfx.py`: realistic layered effects (transient + body + tail), a room
reverb on the whole effects bus, levels set so the big ones hit harder than the voice and the small ones still read.
- **Explosions**: `boom` (crack + sub thump + blast + rumble + debris; put it on every beat) · `smallboom` (a weak pop) · `poof`.
- **Metal**: `clank` (a heavy part lands / a lid) · `clink` (light part, fins, sprocket) · `clunk` (piston knock) · `tick` (a
  valve) · `ratchet` (`dur`: screwing a part in, a bicycle freewheel) · `chain` (`dur`) · `metalslide` (`dur`: a part
  sliding in) · `creak` (`dur`: metal under pressure) · `pings` (`dur`: hot metal ticking).
- **Air / fire**: `whoosh` (`dur`, pans left → right: tosses, big camera moves) · `gasrush` (`dur`: gas rushing, suction,
  exhaust) · `spray` (`dur`) · `strike` (a match) · `fwoomp` (a fuel flash) · `fuse` (`dur`) · `zap` (spark plug) · `steam`
  (`dur`: hot touch) · `wind` (`dur`: cooling air).
- **Machines**: `engine` (`dur`, `r0` → `r1` = seconds between firings at the start → end: 0.3 → 0.045 revs up, 0.075 →
  0.075 idles; idle it under the narration at gain ~0.3, rev it in the beats).
- **Accents / UI**: `thump` (soft drop, cardboard) · `cough` · `pop` (a label appears) · `click` (a finger tap) · `ding` ·
  `sparkle` · `boing` (a cartoon accent, sparingly) · `heartbeat`.
- **Your own sound files**: `cue(t, 'file', { src: 'sfx/clank.wav', gain })` plays any file ffmpeg reads (put it in the
  project). Older names (`sizzle slam thud tock plop slide zip putt inhale`) still map onto the new set.
Rule: **every visible action has a sound** (a part arriving, landing, sliding, clicking; every spark, puff, cough, camera
whoosh), 2-5 cues per line, and the engine is heard whenever it runs. Check the balance after mixing (the booms ~8-10 dB
louder than the speech, the idle ~8 dB under it).

## Old cut mode (still supported)
A shot without `camAt` is a classic cut: `{ id, at, cam: [x, y], zoom, draw }` with a punch-in on the cut and a slow push.
`K.introScene`, `K.likeBreak`, `K.topicReveal`, `K.outroScene` exist for that layout, but this channel's style no
longer uses a greeting, a like break or the long outro.

## Covers (`node tools/capture.mjs thumb <t> "<line 1>" "<line 2>" "<hook tag>" [out.jpg] [--shift=170] [--zoom=1.3] [--dx=0]`)
How to choose and judge a cover that gets tapped: `references/thumbnail.md` (always read it before making one).
`--zoom` enlarges the frame around its centre (the subject bigger), `--dx` slides it sideways; every cover also gets a
`<out>-phone.jpg` copy at Shorts-feed size (270 px wide).
Grabs the frame at t with `OP.noCaptions = true` (no subtitles), writes `thumb/frame.jpg`, and screenshots
`thumb/cover.html` (1080x1920): dark fade at the top, line 1 white, line 2 big yellow (both shrink to fit), a red tilted
hook tag, the frame shifted down `--shift` px, the channel badge (name + tag pill from `brand` / `lang`) at the bottom.
Edit `thumb/cover.html` for a different layout; keep the badge.

## QA pitfalls
- The host cropped at the frame edge after a push-in (move his walk target or the camera key).
- Dizzy stars or sweat hidden behind his head (use the host flags), or his body covering what he is doing (the match
  at the intake): put him beside the action.
- Subtitles in a Tamil video, or an English caption covering a pill, callout or the subscribe button.
- A background that doesn't fit the topic (the motorbike workshop reused for a kitchen topic).
- A callout label covering the part it names, or two callouts at once on a busy frame.
- A big moment keyed to a word in the middle of a Sarvam line (estimated time): key it to a beat or a line edge.
- A cloud drawn as a ring of dots (use `sqrt(rnd)` radii plus a soft radial fill).
- A part visible before its word; contents drawn outside their chamber (clip them).
- Pills overlapping a busy background prop: keep the top centre of the background calm.
- Any channel banner, logo or name drawn in the video: remove it (the brand lives on the cover only).
