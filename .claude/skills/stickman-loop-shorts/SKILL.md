---
name: stickman-loop-shorts
description: Make ~55-60 s LOOPING Tamil (or English) stickman explainer Shorts in the fast "hook → stakes → 3 steps → surprise → loop line" structure, hosted by the channel's fixed stickman, for the What's In - Tamil channel. One side-view strip world with whip glides, transitions with character (an iris that opens out of a story object, a tilt to a top-down map for the step overview), a hook that must pass the user's hook checklist (action with stakes in frame 1, payoff by 1.5 s, a shocked host, a big first-line caption), no step pills, no other subtitles in Tamil, English words drawn in English letters, the last frame = the first frame. Voice is Sarvam Aparna at 1.2x, or the user's own final voice file. Ends with an upload pack and a bright custom cover (subject → arrows → results on a sunburst). Use whenever the user asks for a short "in the new structure", a loop short, a 1-minute short "like the milk packet video", or gives a how-is-X-made / how-does-X-reach-us topic for the channel and expects this format. For the older long "build it one problem at a time" explainer (100-170 s with step pills), use stickman-explainer instead.
---

# Stickman Loop Shorts

A finished vertical ~57 s Short that loops seamlessly, from a **topic + language**: script → user edits → approval →
voice → one continuous 2D strip world → sound → MP4 → upload pack with a custom cover. Everything is code: canvas
drawing, headless Chrome, ffmpeg (NVENC on the RTX card), numpy sound. No AI images or video.

`SKILL` = this folder. The engine, host, kit, voice scripts and sound tools are the same as `stickman-explainer`
(copied here, sharing its Python env `~/.stickman-explainer/venv`; run `SKILL/scripts/setup.sh` only if that env is
missing). **The template is the finished milk short** (its hook predates the hook checklist and fails it: see the note at the end of `references/hook-checklist.md`) ("Packet பால்குள்ள என்ன இருக்கு?", milk-ta, 58.5 s): read its
`src/shots.js` before writing a new one, every technique below is in it.

Projects live in `D:\Edit Videos\projects\<short-name>` (`bash SKILL/scripts/new_video.sh <name> --dir "D:/Edit Videos/projects"`).
On Windows run scripts through `SKILL/scripts/py` with `PYTHONIOENCODING=utf-8`.

## The structure (the user's, fixed)
| time | part | rules |
|---|---|---|
| 0-2 s | **Hook** | **Must pass every item of `references/hook-checklist.md`.** Action with stakes already moving in frame 1, payoff by 1.5 s, tight camera that moves or cuts, the host IN the action with a strong scared / shocked / disgusted reaction, a first line of ≤ ~12 words said within 2 s that describes what's on screen, one sharp sound effect, the first line burned in as a big caption with the key word highlighted. A shocking number can ride on it. No greeting, no logo, no warm-up lead-in. |
| 2-6 s | **Stakes** | Why it matters to you (danger, money, mystery), then the one-line answer up front ("so there are just 3 processes in between"). The overview of the steps is a **top-down map** (see Transitions). |
| 6-45 s | **Max 3 steps** | One strong visual per step, the host acting in each. Cut, zoom or pop new text every 2-3 s. No pause over 0.5 s (no long beats). |
| 45-55 s | **One surprising fact** | Saved for last (the packet colours = fat %, and the price). |
| last 1-2 s | **Loop line** | A half sentence that leads back into frame 0 ("இதே மாதிரி தான்,"). The camera glides back to the exact first frame. No subscribe, no outro, no fade. |

## 1. Intake
Needed: topic and language (default Tamil). Don't ask anything else. The voice is Sarvam **Aparna**
(`aparna_en_edtech`, bulbul:v4-flash) at **speed 1.2**; English would be Ratan (`ratan_hi_documentary`).
The key is `SARVAM_API_KEY` in `D:\Edit Videos\.env`: never print, log or commit it.

## 2. Script: write it, show it, let the user rewrite it
- **Read `references/hook-checklist.md` first** and design the hook scene before the rest: line 0 and its picture must
  pass every item. Under the script table, show the checklist with PASS / FAIL per item. The user's rewrite gets
  the same check again: if their line 0 breaks an item, say which one and suggest a fix. Don't silently change their words.
- ~19 short lines, ~800 characters, natural Tanglish in Tamil script (`references/tamil.md`). Every line ends in `, . ? !`;
  no dashes or `...`. Facts checked against official sources (FSSAI, NDDB, government / university), listed in `sources`.
- Show it as a table: line, text, the picture (what we see, what pops on which word, camera, what the host does) and
  name the world (the stations along the strip).
- **The user usually sends back their own version in romanized Tanglish.** Convert it faithfully to Tamil script (keep
  their words and order, only fix spelling), show it again, wait for "approve". Build nothing and spend no voice credit
  before approval.
- No `pill` on any line (the user removed the top highlighted pills). `captions: "off"` for Tamil. The one exception
  is the hook caption (line 0 burned in big, key word highlighted, drawn in `ui()`; `"hookKey"` on line 0).

## 3. Voice
1. `SKILL/scripts/py SKILL/scripts/voice.py <proj> --cost`, tell the price (~₹1.6 for 800 characters), then voice it
   (`"speed": 1.2` in script.json).
2. **The user often records or edits the final voice** (they splice their own words into the Sarvam take and send
   "Milk Voice edit.wav"-style files, placed in `data/`). Then: `use_voice.py <proj> "<their file>"` (it re-times every
   line and word), keep a copy of the old take, and **never run voice.py again** on that project. Re-check timing
   (`capture.mjs check`) and re-point anything keyed to word times.

## 4. Build the world (read `references/kit.md` once, then the template's shots.js)
- **One side-view strip** with stations along x (village → road → plant → shop). Constants at the top (`COW, SOC, CHL,
  TK0, DX0 … SHOP`). Background: sky gradient + parallax ridges + palms. Fill each station with props that belong there.
- **Camera keys** `[t, target, moveSeconds, whip?]`: glides are eio with geometric zoom; short moves (≤0.6 s) draw
  white speed streaks unless the 4th element is `false`. Push in so the subject fills the frame; keep the host fully in
  frame (check the left edge on every push-in: the most frequent bug).
- **The loop:** `shot.noFade = true` (main.js already honours it), the last key returns to the hook camera, the hook
  scene is a pure function of t, and nothing that only belongs to the start (e.g. the counter) is drawn at the end.
- **Transitions with character, not plain whip-pans** (the user asked for these):
  - *Iris out of a story object*: after the hook line, the next scene opens in a circle growing out of the cow's nose.
    In `ui()`: clip to outside the circle (`rect` + `arc`, `clip('evenodd')`), re-render the world with the outgoing
    camera (`FORCE_HOOK` makes the host draw his hook pose), vignette, counter, then a white + ink ring. The incoming
    camera key is a cut (`0.01`, whip `false`) framed so the object is on screen.
  - *Tilt to a top-down map* for "N processes": the camera rises into the sky while a screen-space map swings down from
    above (scaleY 0.3 → 1); fields, river, palms from above, the road, places with labels, a yellow route that draws
    with a tiny vehicle on it, and the step chips popping on their words. Leaving it, the map zooms into the first
    place (×4.5, fade) while the camera dives down to that station.
- **Travel takes time:** a vehicle drive gets ~3 s on screen and real road (km stones passing), the camera follows,
  and the host rides along and then runs in from it (never pops in or out of the frame).
- Pop-ups per 2-3 s: chips (`4°C`, `72°C`, a countdown `15 s → 0 s`, `டக்!`), callouts on machines (English names),
  a magnifier circle for things too small to see (germs), sound words.

### The rules the user's corrections taught (check every one before showing anything)
1. **English words in English letters** on screen: SOCIETY, DAIRY, COLD ROOM, CREAM, PACKETS, callouts, `500 ml`.
   Tamil words stay Tamil (பால், கடை, கிருமி!, சூடு). Mixed signs read naturally: "பால் SOCIETY", "பால் DAIRY",
   "PACKETS / தினமும்". In the narration they stay Tamil script.
2. **No step pills / top highlighted bar.** The map carries the step overview; chips carry the numbers.
3. **Sign boards sized to their text** (`board(txt, cx, cy, size, bg, fg, h)` measures the text). No hard-coded widths.
4. **Props must move the way the real thing does**: a jug is held by its handle and tips its spout DOWN toward the
   funnel, liquid stays level inside, the stream leaves the spout; a film roll / tube carries the same print as the
   finished packet; a form-fill-seal machine shows the pouch hanging under the jaws, filling (puffing), the jaws sealing
   (glow), a knife sliding through the seal, then the packet dropping. Ask: "would a viewer who has seen the real thing
   say this is wrong?"
5. **Animals and side characters in the same stick style**: the cow has thin ink stick legs and hooves like the host.
6. **Side characters dressed Tamil**: a shopkeeper in a white banian (scoop neck, armholes, ribbed hem), a checked
   thundu over the shoulder, a moustache (`shopkeeper()` in the template). Never the host's outfit; never Western hats.
7. **Sound under the voice**: machine loops in the hook stay low (tick ~0.2, motor ~0.18 gain); check the mix is
   ~4-5 LU above the narration in every section, the same at the start as in the middle.
8. **Frame every gag**: the host fully visible beside what he acts on (not covering it), head effects on top.
9. Keep the brand banner on a back wall, the host's look fixed (`core/host.js`, no chest badge).

## 5. Sound
`tools/sfx.py` has pour, hum, motor (rattle), turbine, steam, fry, wind, sniff, paw (footsteps), rustle, birds, ratchet,
metalslide, clank, thump, pop, ding, sparkle, whoosh, poof, boing, screech, heartbeat… Every visible action gets a cue;
`file` cues and zero-gain cues are filtered out. Then `capture.mjs cues` → `py tools/mix.py .` → loudness check per
section (`ffmpeg -ss A -to B -i data/mix.wav -af ebur128 -f null -` vs the same on `data/narration.wav`).

## 6. QA: never show a frame you haven't looked at
**Hook gate first:** render `0,0.5,1,1.5,2,3` and frame 0 full size, run every item of `references/hook-checklist.md`
(scene, camera, stickman, first line timing from `capture.mjs check`, the sound cue on the action, the caption from
frame 0, frame 0 as a still) and write PASS / FAIL per item in your report. Fix every FAIL before the full QA.
`node tools/capture.mjs check` (CHECK OK; a hook-ends-after-3 s warning is fine when the action shows from frame 0).
Render frames around every transition and gag (`capture.mjs frames review/k "0.5,3.3,3.45,…"`), tile them
(`capture.mjs sheet review/all.jpg 1 8`, or PIL with the system `python`: the skill venv has no PIL, and ffmpeg
drawtext fails on Windows for lack of fontconfig), read every sheet, then crop the details full size (the jug, the
machine, the shopkeeper). Check: the iris centre sits on the object, the map's chips don't hide places, the host is
never cut by the frame edge, boards hold their text, the loop frame matches frame 0. Fix, re-render, re-check, and tell
the user what you caught. Say plainly if the final MP4 was not watched end to end.

## 7. Render and deliver
`node tools/capture.mjs video renders/<name>.mp4` in the background (~100 s on the RTX 3050), then a phone copy
`ffmpeg -i in.mp4 -vf scale=720:-2 -c:v libx264 -crf 26 -c:a aac -b:a 128k -movflags +faststart <name>-phone.mp4`, sent
with SendUserFile. Name revisions `-v2`, keep the earlier render. Upload nothing.

## 8. Upload pack (when asked) — the new cover style
**Cover** = a custom scene, not a video frame: `node tools/capture.mjs thumb 1 "<line 1>" "<line 2>" "" renders/thumbnail.jpg --shift=0 --cover`
(the `--cover` flag sets `OP.coverMode`, and `shot.ui` draws `coverScene()` instead of the world). See
`assets/cover-example.jpg`. The recipe:
- Bright blue sky gradient with white sun rays from the middle, a warm glow, a few 4-point sparkles (never "×" shapes,
  never on the subjects).
- The story in one picture, top to bottom: **the source → coloured arrows → the results**, big and readable (the cow
  on a green hill, three thick curved arrows in the packet colours, the three packets large with white stickers
  "6% / 4.5% / 3%" on their bodies). Arrows must be fully visible: nothing sits on their heads.
- Title (thumb/cover.html): placed lower (top ~230 px), tilted -2°, line 1 white ~130 px, line 2 big yellow ~190 px,
  thick dark outline, a solid 3D drop shadow, an orange glow. Only a light shade at top and bottom (no dark band).
  No hook tag unless it has its own space.
- The channel badge (What's In தமிழ்) at the bottom. Everyday English words stay English ("Packet").
**Title**: it must promise what the first scene shows (hook checklist). A curiosity question in Tanglish, e.g. the user's pick "Packet பால்குள்ள என்ன இருக்கு?" (+ optional emoji);
offer 2-3 alternatives built on the surprise fact, the danger, or the number, and use the user's wording when they
give one. **Description**: hook sentence, the 3 steps in one paragraph (each machine and what it does), the surprise,
a subscribe line naming What's In - Tamil, `#shorts` + 4 hashtags. **Tags**: ~20, comma separated. Write it all to
`renders/UPLOAD.md` and send the cover with SendUserFile.

## Never
Build or spend voice credit before approval; re-run voice.py after the user supplies their own voice; add step pills,
Tamil subtitles beyond the hook caption, a warm-up lead-in, a calm or happy hook, a hook that fails any item of the
hook checklist, a greeting, a subscribe line or a fade; write English words in Tamil letters on screen; hard-code a
sign width; let a prop move impossibly; draw a cow or person in a different style from the host; dress side characters
like the host or un-Tamil; let the hook machine noise compete with the voice; show the key or the user's email; upload
anything; overwrite a user's project without asking; ship a frame you haven't looked at.
