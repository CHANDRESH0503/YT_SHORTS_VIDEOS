---
name: stickman-explainer
description: Make narrated 2D explainer videos (2 to 3 minutes, vertical) in English or Tamil (natural Tanglish) that show how any product works by building it from scratch, one problem at a time. A simple base idea turns into the real product on screen; each step shows a problem, then the one new part that fixes it; then the finished product runs once while the narrator explains the whole working end to end. One continuous camera move in a world designed for the topic, ✗ / ✓ step pills and part callouts (word subtitles in English only), silent beats for big moments, polished 2D. The channel's fixed stickman acts and clowns inside the world. Fully in code, voiced by Sarvam AI Aparna, the educational persona (aparna_en_edtech), in both languages, plus cover, title, description and tags. Use whenever the user gives a topic to explain as a short, asks how a product, machine or device works, asks for an explainer / "why does" / "how does X work" / science or general-knowledge short, mentions the stickman host or their explainer channel, or asks for a Tamil or Tanglish explainer video (தமிழ் விளக்க வீடியோ), even if they only give a topic and a language.
---

# Stickman Explainer

A finished vertical explainer video from a **product + language (English or Tamil)**: script → voice + transcript → **the user's approval** → one
continuous 2D world built piece by piece → sound and music → MP4. Everything is code: canvas drawing, headless Chrome,
ffmpeg, numpy sound. No AI images or video. `SKILL` = this folder. **Every project lives inside the YT_VIDEOS repo, in
`YT_VIDEOS/projects/<short-name>/`, never anywhere else** (the user's rule; `new_video.sh` puts it there and refuses a
folder outside the repo). Older projects in `~/stickman-explainer/` stay where they are; never start a new one there. The template (`SKILL/template/`) is a complete worked example of everything
below: **"பைக் எப்படி ஓடுது?" (How does a motorbike work?)** in Tamil, 32 lines, ~155 s. The same video was also made
in English ("How does a bike run?", see `references/english.md`). The template was made before the working run-through
and the channel-data opening became rules: keep its build, but every new video opens on the finished product (not the
cracker), adds the run-through after the last fix and drops the subscribe line (section "The two fixed rules").

**Two channels, one look.** Tamil videos are for **What's In - Tamil** ("What's" white + "In" glowing cyan + the orange
தமிழ் pill; its logo is the user's channel icon `YT_VIDEOS/brand/icon_whatsin.jpeg`, the host popping out of a box
labelled What's In தமிழ், copied to `template/assets/logo.png` and `channel/logo.png`: if the user changes that file, copy it
again (800x800 PNG)). English videos are for
**How is this** (the name alone, no pill, `template/assets/logo-en.png`). The brand follows `lang` automatically
(`CHANNELS` in `lib.js`; `"brand": {"name", "tag", "logo"}` in script.json overrides). The channel art is in `SKILL/channel/`:
the profile logo (`logo.png`, the user's icon, never redrawn) and the banner (2560x1440, everything inside YouTube's
1546x423 safe area: edit `brand.html`, then `node render.mjs` there, which renders the banner only). The old Tamil channel name "How is this தமிழ்" is retired: never use it.

## The two fixed rules of every video (the user set them)
1. **Build the product from scratch, then explain how it works.** Whatever the product (a motorbike, a fridge, a mixie,
   a ceiling fan, a pressure cooker, a phone camera, a lock), the video **opens (0-3 s) on the finished product doing
   the surprising thing the title asks about**, as a brief preview, then by 0:10 the camera is in close on **the one
   physical idea it runs on** (a blast, a magnet, a spring, cold from evaporating liquid) as a real cause → effect, and
   from that idea it builds the real product on screen, one essential part at a time, until it is complete. No part appears unexplained: every part arrives as the fix for a
   problem the viewer just saw. Once it is built, the **working run-through**: the finished product runs, and the
   narrator follows one full cycle through every part in order ("Now watch it all work together." "Petrol and air come
   in." ...), the camera gliding from part to part as each one is named, so the viewer leaves knowing how the whole thing
   works, not just a list of parts. The run-through fills the final 15-25 s and the video ends on the working result.
2. **Length: at least 2 minutes, at most 3 minutes** (120-180 s, the final MP4, beats and outro included), and
   **aim for 2:00-2:15** (the channel's best-viewed Shorts were the short ones; `references/retention.md` section 0).
   Plan for it while writing: `estimate.py --dry` on the draft must pass before voicing (section 2).
   Too short: add a real missing step or a clearer comparison, never padding. Too long: merge or drop the most
   technical step. After the voice, `capture.mjs check` fails outside 120-180 s; fix the script, don't stretch beats.

## The style (measured from the reference channel the user picked)
The model is the "build it yourself" explainer: **a problem appears, one new part fixes it, then the next problem
appears**, until the real machine exists. Slow and clear; every viewer should follow it with the sound off.

| part | what happens |
|---|---|
| **Hook (0-3 s)** | **The title's object already doing something surprising** from the very first frame (the motor stops and the water column holds; the wheel spins). Line 0 **asks the title's exact question**, then a short **silent beat** so the moment plays on its own. No greeting, no channel intro. |
| **Base idea (by 0:10)** | The camera pushes into **one real cause → effect in close-up**: the physical idea the product runs on (the check valve flap slams shut against the back-flow; the spark shoves the piston that turns the wheel). For a chain product, connect the first cause to what frame 0 showed. |
| **First fix (by 0:30)** | The first ✗ problem, the ✓ part that fixes it and the visible change it makes, all before 0:30. |
| **Problem → fix chain** | The body of the video. Pattern per step: **"ஆனா / But" + the visible problem** (red ✗ pill) → **"சோ / So" + one new part** (green ✓ pill) → **"இது [name] / This is the [name]"** (callout on the part). Show the problem happening on screen before the fix arrives. |
| **Big moments** | Every bang, launch or reveal gets a `beat`: the narrator stops for 1-1.6 s and the viewer just watches. |
| **Working run-through** | The final 15-25 s: the built product runs one complete cycle through all its parts in order, the camera visiting each, callouts flashing as they are named (pill ● "How it works"). 3-6 lines. |
| **Ending** | One short line on the working result ("Now the bike is ready!", the host rides it), under ~8 s. **No subscribe line, no subscribe button or end card** (the channel's retention report). The last second echoes frame 0 (same framing, the product doing the hook's action) so a replay loops cleanly. No like break, no like / share / comment list. |

Pick the problems a 12-year-old would ask about, and **skip the deeply technical ones** (the motorbike skips timing
belts, carburettor detail, gears and the clutch), but keep every part the product cannot work without. Usually 8-12
problem → fix steps plus the run-through (at 2:00-2:15, usually 6-9); the video must land at **120-180 s**. Clarity beats length, but never pad.

### Keep them watching (no reason to swipe in the middle)
Viewers leave at two places: the first 3 s and **the middle, right after a question is answered and before the next one
is open**. Read `references/retention.md` before writing a script; its core:
- **The swipe test, on every line:** "if I swiped now, what would I miss?" Something must always be unsolved on screen.
- **Close one, open the next in the same breath:** right after "This is the [part].", the next trouble is already
  happening ("But…"). Never more than ~20 s without a new ✗ problem, a question or a big moment.
- **The opening checkpoints (the channel's own data, retention.md section 0a):** 0-3 s the title's object doing
  something surprising + line 0 = the title's question; by 0:10 one real cause → effect in close-up; by 0:30 the first
  problem, its fix and the visible change. The cover's promise is the first frame (~96 % of views come from the feed).
- **A payoff in the middle (35-65 %)**: the first time the half-built thing really works, with a beat, a hard sound
  and a host reaction. Gags go on the slow spots (the middle third, just before the run-through).
- **The picture changes every 2-3 s** (part drops in, camera moves, pill flips, host acts); no line over ~8 s of talk.
- **Short tail:** run-through in the final 15-25 s at full energy, end on the working result (no subscribe), a
  loop-friendly last frame.
- `estimate.py --dry` prints a **retention map** (hook over 3 s, line 0 not a question, first fix after 0:30, long
  lines, dead air, gaps without a new problem, no mid payoff, run-through outside 15-25 s, long ending, a subscribe
  line, length outside 2:00-2:15): fix every warning in the script before voicing.

### The look
- **One world, one camera, no cuts.** The whole video is one place and one camera path: push in on a part, glide to
  the next thing, pull out to show the whole. A hard cut only when the scale changes completely (and then prefer a zoom
  through).
- **Design the world for the topic.** Never reuse the motorbike workshop by default: pick the place where the thing
  really lives and paint it (`buildDecor`): a garage / workshop for engines and vehicles, a kitchen for cooking and
  fridges, a bathroom for plumbing and soap, a lab bench for chemistry, a street for traffic lights, a sky / space scene
  for planets and planes, a farm field for plants and rain, a living room for TVs and phones. Fill it with 6-10 props
  that belong there (shelves, tools, jars, window light), blurred and dimmer so the subject stays the brightest thing,
  **No channel banner, logo or channel name anywhere in the world or on screen during the video** (the user's rule):
  the brand appears only on the cover badge. Name the setting in the review message so the user approves it.
- **The same object grows** in the same place: each fix adds one part to it on the word that names it.
- **On-screen text**: the step pill at the top centre (✗ problem red · ✓ fix green · ● idea orange) and a callout on a
  leader line naming the part, in both languages. **Subtitles only in English**: word-synced, 2-3 words in heavy white
  with one yellow word, in the lower third; they never run across a comma or full stop, drop the commas and full stops,
  never highlight small words (the, to, is…), and move up on the subscribe line so the button stays clear
  (`captions.js`; `"caps": "WORDS | *WORD"` on a line overrides). **Tamil: no subtitles**, only the key terms. Every word
  drawn in the world follows the language too: sound words (BOOM! / டமால்!, PUFF! / புஸ்!), chips (PETROL / AIR,
  1 SUCK · 2 SQUEEZE · 3 BANG · 4 BLOW), the subscribe labels.
- **Polish**: soft contact shadows, metal gradients, cut faces hatched like a technical cutaway, additive glow on fire
  and sparks, a blurred (depth-of-field) background with parallax, a warm key light, vignette and faint film grain.
  Particles fill volumes (no rings of dots). Nothing sits frozen for more than a second.

### The host is a character, not a presenter
The narrator is a voice-over; the stickman lives **inside the world, acting** (no lip-sync, `talk: 0`): he lights the
cracker with a long incense stick, gets blown back sooty and dizzy, tosses parts in, covers his ears, pedals a bicycle to
show the crank idea, gets buried by a pile of crackers, tries a matchstick in the intake (FWOOMP), coughs in the exhaust,
burns his hand on the hot engine, rides the finished bike. **At least one funny beat every 2-3 steps.** Gags are
temporary (soot, dizzy stars, sweat, knocked over); his look never changes.
- **Head effects go on top of him**: dizzy stars and sweat are `host({ dizzy: true, sweat: true })`, drawn after his
  body and riding along with jumps and knock-backs. Never draw them with `K.dizzy` / `K.sweat` before `host()`: his head
  covers them.
- **What he does stays visible**: when he acts on something (lights a match at the intake, pours, presses, plugs in), he
  stands BESIDE it and reaches toward it, so his hand, the prop and the effect are all in clear view. Never park him
  between the camera and the action (the first matchstick gag had his body over the intake: you saw nothing).

**The host is fixed.** Same look in every video (`template/src/core/host.js`, see `assets/host-sheet.png`): never restyle
him, never dress a side character like him. **His tunic is plain: no logo or badge on his chest** (the user removed
it; `HOST.badgeOn: false`; the old sheet still shows a badge, host.js is right). No channel banner or logo is drawn in the video (the user removed it): the template has no `buildPoster()`.

## 0. First use on a computer
`bash SKILL/scripts/setup.sh` until it prints **All set** (Node 22+, ffmpeg, Chrome, a Python env in
`~/.stickman-explainer/venv`, the Kokoro English voice ~340 MB, Whisper small.en, and a Tamil voice test). Install anything
missing the free, official way; ask before anything that needs a password. Then `bash SKILL/scripts/selftest.sh` must
print **SELFTEST PASSED**. On Windows run the scripts in Git Bash.

## 1. Intake (one short message, only what's missing)
Needed: **the product** (topic) and **language** (`en` / `ta`). If either is missing, ask for both in one message,
with the defaults stated so "just go" works. If the topic is not a product (a pure science question), pick the product
that shows it best and say so in the script header.

**The voice is always Sarvam AI "Aparna", the educational persona** (`"tts": "sarvam"`, `"voice": "aparna_en_edtech"`,
`"sarvam_model": "bulbul:v4-flash"`, `"speed": 1.2`, the standard pace since 2026-12-10), **in both Tamil and English** (the user set it; the language comes
from `"lang"`: ta-IN / en-IN). Paid from the user's own Sarvam key (`SARVAM_API_KEY` in a `.env` in the project folder or
a folder above it; never print, log or commit the key). Do not switch to another persona (Ratan, Aparna companion) or
a free voice unless the user asks; if Sarvam fails (no key, no credit), stop and tell them instead of swapping voices.
Free voices (Edge Tamil, Kokoro English, `voice.py --list`) are only for a user-requested preview.
Don't ask anything else.

## 2. Script, voice and transcript, then wait for approval
**The first thing the user sees is the audio and its transcript. Nothing is built until they approve both** (the user's
rule). It holds in goal, auto or "just go" runs too: stop at this gate and wait.

First pick the **base idea** (the one physical principle the product runs on: the "scratch" it is built from), the
**problem → fix chain** (one new part per fix, until every essential part exists) and the **working run-through**. Then write the whole narration, with
for each line: the spoken text, the pill (✗ / ✓ / ●), and the one-line picture (what we see, what appears on which word,
what the camera does, **what the host does**) and where a silent beat goes. The working draft looks like this:

```
TITLE: பைக் எப்படி ஓடுது?   ·   Tamil · ~130 s (estimate.py --dry) · voice Sarvam aparna_en_edtech · WORLD: a warm garage workshop
BASE IDEA: a cracker blast · CHAIN: power wasted → cylinder → no way out → piston → only up/down → crank → one push only
→ petrol + air spray → intake valve → who lights it? → spark plug → weak bang → squeeze first → smoke stuck → exhaust valve
→ 4 steps → too hot → cooling fins → wheel is far → chain → bike ready
 0 HOOK  இந்த வெடி, எல்லா பைக்லயும் இருக்கு!   [host lights a cracker with a long incense stick · BEAT 1.6 s: BOOM, he's blown back, sooty]
 2 ✗ பவர் வேஸ்ட்   ஆனா அந்த பவர் எல்லாம், சுத்தி வேஸ்ட்டா போகுது.   [gas arrows fly off in every direction and fade]
 3 ✓ சிலிண்டர்     சோ, பட்டாசை ஒரு ஸ்ட்ராங்கான இரும்பு டப்பாக்குள்ள போட்டு மூடுவோம். இது சிலிண்டர்.   [cylinder drops in, he tosses a cracker in, lid slams]
 ...
   ● HOW IT WORKS  (the run-through: the engine runs one full cycle, the camera visits each part as it is named)
30 ✓ பைக் ரெடி!   ஒரு சின்ன பட்டாசுல ஆரம்பிச்சோம். இப்போ, பைக் ரெடி!   [he rides; camera follows]
31 இது மாதிரி இன்னும் நிறைய பாக்க, சப்ஸ்கிரைப் பண்ணுங்க!   [subscribe button tapped on சப்ஸ்கிரைப்]
SOURCES: Britannica, Gasoline engine …; Britannica, Crankshaft …; HowStuffWorks, How Motorcycles Work …
OPENING STORYBOARD (read it as if muted at phone size; each must be YES):
 0:00-0:03  [the title's object, big, already doing the surprising thing] · line 0 = the title question?
 by 0:10    [the one cause → effect, in close-up]                          · clear with the sound off?
 by 0:30    [first ✗ problem → ✓ part → the visible change]                · pills tell it alone?
```
(The worked example above still shows the old cracker opening and subscribe line; a new script opens on the product
doing the title's surprising thing and ends on the working result.)
**Then voice it** (no separate text approval first):
1. `bash SKILL/scripts/new_video.sh <short-name>` → copies `SKILL/template/` (the motorbike, complete and working) to
   `YT_VIDEOS/projects/<short-name>/`.
2. Write its `script.json`: `lang`, `tts` / `voice` / `sarvam_model`, `captions: "off"` (Tamil; English gets subtitles),
   `lines` (each with `part` `hook | build | end`, `text`, `pill: ["x" | "ok" | "dot", "text"]`, `picture` (the one-line
   picture, shown in the transcript), `beat` where needed), `sources`. No `cta` and no subscribe line (the template's
   last line, its `cta` and the subscribe button in `shots.js` `ui()` are removed in new videos).
3. `SKILL/scripts/py SKILL/scripts/estimate.py <proj> --dry` must say 120-180 s (aim for 2:00-2:15, ~125-132 s on the
   estimate: the real voice can drift ~10 %, and under 120 s fails) and its **retention map** should list no swipe
   risks. Then check the **opening storyboard** against the three checkpoints (muted, phone size, in your head: is the
   title's object visible at once, the first cause → effect clear by 0:10, the first problem visibly fixed by 0:30?); rewrite until it does, before any paid call. Fix
   a warning by rewriting the story (bring the next problem forward, split a step, move a payoff), never by adding a
   stock connector or a padding line. After the voice, run it again: it then maps the real timing.
4. **Sarvam (paid):** `SKILL/scripts/py SKILL/scripts/voice.py <proj> --cost` (note the price: list price, e.g. ~₹3.6 for
   a 155 s script on bulbul:v4-flash), then `SKILL/scripts/py SKILL/scripts/voice.py <proj>`. It writes
   `data/narration.wav` and `data/transcript.md`. Each line is cached in `data/tts/`: only changed lines are paid again.
   Word times inside a line are placed by letters (~0.15 s), so key big moments to line starts / ends and beats.
   - **English:** then `words.py <proj>` (Whisper: exact word times, which the subtitles need) and `check_voice.py <proj>`
     (Whisper transcribes every line and flags any that doesn't say what the script says; a persona can rush a list:
     "Suck in, squeeze, bang" came out "Suck in, School, Ang"). Fix such a line (full stops between list items slow it
     down), re-voice and check again before showing it.
   - `voice.py` warns when the narration is outside 120-180 s: fix the script and re-voice before showing it.
   - No voice possible (Sarvam down or out of credit): stop and tell the user.

**The approval message**, then stop:
- the audio file's full path (`<proj>/data/narration.wav`) and its real length;
- the transcript: paste the table from `data/transcript.md` (line number, time, spoken line, silence after, pill,
  picture) and give its path;
- title, language, WORLD, BASE IDEA, CHAIN and SOURCES;
- what the voice cost, and for English any line `check_voice.py` still flags;
- the retention map on the real voice (`estimate.py <proj> --dry`), and why any warning left is fine;
- the opening storyboard (0:00 / 0:10 / 0:30) with the real times of those lines;
- end with **"Listen and read: approve, or tell me what to change (by line number)?"**

**Changes:** edit `script.json`, run `voice.py` again (plus `words.py` and `check_voice.py` for English), then send the
new audio and transcript and ask again, until they say yes. If a word sounds wrong but the text is right, change that
line's spelling or punctuation (identical text returns the cached take). If the user sends their own clip, use
`use_voice.py` (section 5) and ask again; it refreshes the transcript. `voice.py` replaces their clips, so keep the path of every
clip they send and, after any re-voice, apply each one again with `use_voice.py --line N` before asking. A reply that asks for changes is not an approval.

**Writing rules.**
- Slow and clear: short sentences, one idea each, connectors that carry the chain ("ஆனா", "சோ", "இப்போ" / "but", "so",
  "now"). Name each part with "இது [name]." / "This is the [name]." right after it appears.
- **No greeting, no "welcome back", no like break, no like / share / comment outro, no subscribe line.** The last
  line is the working result.
- **From scratch, then the run-through**: the first build line names the bare idea, every later part arrives as a fix,
  and after the last fix comes the run-through (pill `["dot", "How it works"]` / `["dot", "எப்படி வேலை செய்யுது"]`):
  "Now watch it all work together." then one line per stage of the cycle, each naming the part that does it, in order.
  It recaps the working, so no new parts appear in it.
- The hook is line 0, spoken from 0 s: **the title's question** about the object on screen, ~5-7 Tamil words (under
  3 s), followed by a short `"beat"`. Line 1 (or 2) brings the one cause → effect, finished by 0:10.
- Put `"beat": 1.0-1.6` on the line right before each big moment (the blast, the piston slam, the engine starting, the
  ride). Beats are for big moments only, never to reach 2 minutes. The narrator goes silent; the picture carries it.
- **Punctuation drives the voice**: every line ends in `,` `.` `?` or `!`; commas where a speaker breathes. Never `-` `–`
  `—` or `...` in the narration (`voice.py` refuses them).
- Numbers as said ("நாலு ஸ்டெப்", "four steps").
- **Tamil is natural Tanglish** in Tamil script: read `references/tamil.md` before writing. **English**: read
  `references/english.md` (plain spoken English, the Aparna voice, the bike script as the model).
- Every fact checked against a reliable source (Britannica, NASA, university / government sites), listed under SOURCES.
  Simplify, but every step must be true. Original writing only; never copy another creator's script or frames.

## 3. Build (only after the user approves the audio and transcript)
The project, `script.json` and the voice already exist (section 2). Don't change the narration now without sending the
new audio and transcript for approval again.
1. **Read `SKILL/references/kit.md` in full** (world mode, camera, pills, callouts, FX, the acting host, the kit).
2. Rewrite `src/shots.js` for the topic, keeping its structure: the background world **designed for the topic**
   (`buildDecor` painted once and blurred, `background(t)` with parallax, `floor()`), the topic's object as **one function with one option per part**
   (`engine({ head, plug, crank, intake, exhaust, fins, fill… })`), the key moments (`Bt(i).s` for beats, `Wn(n, i)` for
   words), the camera path (`camPath` keys per line), the host's walk + per-line acting (`drawHost`), the callout list,
   and the sound cues. The **run-through** lines: the finished product animating its full cycle (moving parts,
   flows, glows), the camera gliding to each part on the word that names it, its callout flashing again. One `shot` with `camAt`, `bg`, `draw` (world units) and `ui` (screen space).
3. In the project: `node tools/capture.mjs check` (must print **CHECK OK**; it fails when the video is under 120 s or over 180 s, and
   warns if the hook's big moment is after 3 s)
   → QA (section 4) → `node tools/capture.mjs cues` → `SKILL/scripts/py tools/mix.py .` →
   `node tools/capture.mjs video renders/<name>.mp4` (run long renders in the background).
   **GPU**: the render uses an NVIDIA card automatically when there is one: Chrome is asked for the high-performance
   GPU and ffmpeg encodes with NVENC (`h264_nvenc`). `node tools/capture.mjs gpu` prints which card Chrome draws on and
   which encoder runs; `NVENC=0` forces the CPU encoder. NVENC is test-started first: if the NVIDIA driver is older than
   the ffmpeg build needs, it says so and encodes on the CPU (Chrome still draws on the NVIDIA card); tell the user that
   updating the NVIDIA driver turns GPU encoding on.

## 4. QA: never show a frame you haven't looked at
Render one frame per second (`node tools/capture.mjs frames review/f "0.5,1.5,…"`) and tile them into contact sheets
(or `capture.mjs sheet review/all.jpg 2 10`: step seconds, columns). Read every sheet, then key frames full size. For every frame:
- **Length:** 120-180 s (`capture.mjs check`; `ffprobe` the final MP4 too).
- **From scratch:** the video starts from the bare idea; every part of the finished product was built on screen with
  its problem shown; the run-through shows the whole product working, each part highlighted as it is named.
- **Opening, muted at phone size** (before the full render): `node tools/capture.mjs frames review/open
  "0.3,1.5,3,6,10,15,20,25,30"`, then tile them small (`ffmpeg -pattern_type glob -i 'review/open/*.jpg' -vf
  scale=360:-2,tile=9x1 review/open-phone.jpg`) and look without sound: the title's object is big and doing its
  surprising thing in frame 0.3; the cause → effect reads by 10 s; the first problem has its visible fix by 30 s. A
  NO here is fixed before anything else (a narration change goes back through the approval gate).
- **Problem before fix:** each ✗ is visible on screen (gas escaping, piston stuck, smoke trapped, red-hot engine) before
  the ✓ part arrives; each part appears on its word; the pill matches the narration.
- **Camera:** the subject fills the frame (no huge empty floor or wall), moves are smooth, nothing important under the
  top 150 px or the bottom 300 px (Shorts UI). The host is **fully in frame** whenever he matters (the most common bug:
  a push-in crops him at the left edge: move him or the camera).
- **Text:** callout labels fully on screen (they flip sides automatically, but check), never covering the part they
  name; pills readable; Tamil text not clipped.
- **Quality:** shadows under everything on the floor that move with it (the host walking and jumping, a part dropping in, the bike riding) and never stay behind or float; glow on fire and sparks; clouds and mist filled, not rings; metal
  has gradients, cut walls hatched; background soft; vignette on.
- **Host:** on-model, acting in most steps, a gag every 2-3 steps. **Dizzy stars and sweat show on top of his head**
  (never behind it). **Whatever he does is visible**: the prop in his hand, the thing he touches and the effect (flame,
  puff, splash) are not covered by his body; step through every gag 0.3-0.5 s apart.
- **Subtitles (English):** one phrase per caption, never split across a full stop, never covering a step pill, a callout
  or the subscribe button; none in Tamil videos.
- **World:** the setting fits the topic and stays behind the subject (blurred, dimmer).
- **The middle holds (references/retention.md):** step through the contact sheet: no 3 s stretch where nothing new
  happens on screen; every ✓ naming is followed at once by the next trouble on screen; the mid payoff (35-65 %) plays
  big with its sound and a host reaction; the run-through moves the camera on each named part; the last second echoes
  frame 0.
- **Sound is half the video:** every visible action has its sound (kit.md, Sound); the beats are filled by the effect, not
  silence; booms hit harder than the voice, the idling engine stays under it; voice always clear.
Fix, re-render, re-check. Tell the user what you caught and fixed.

## 5. Deliver: the video AND its upload pack, every time
A video is not finished until its upload pack is made: never stop at the MP4. Without being asked, finish with
**the thumbnail, the title, the description and the tags**, in the video's language, saved in the project and shown in
the final message.

1. **Video**: `renders/<name>.mp4` and a phone copy (`ffmpeg -i in.mp4 -vf scale=720:-2 -c:v libx264 -crf 26 -c:a aac
   -b:a 128k -movflags +faststart renders/phone.mp4`, ~25 MB). `ffprobe` its length: 120-180 s.
2. **Thumbnail (the most important part of the pack: it decides whether anyone taps).** Read
   `references/thumbnail.md` and follow it: pick 3 candidate moments, render each
   (`node tools/capture.mjs thumb <t> "<line 1>" "<line 2>" "<hook tag>" renders/thumb-a.jpg [--zoom=1.3] [--dx=N]
   [--shift=N]`), judge them on the `-phone.jpg` copies (feed size) against its checklist, keep the best as
   `renders/thumbnail.jpg` (1080x1920, < 2 MB), and look at it full size before sending. Say in one line why it wins.
   The cover shows the same object as frame 0 (the feed shows the frame, search shows the cover).
3. **Title** (< 70 characters): **the same specific question line 0 asks** + 1-2 emoji + the hook ("How Does a Bike Actually Run? 🏍️💥 It Starts With
   a Firecracker!"). It matches the thumbnail's promise but does not repeat its words.
4. **Description**: one hook sentence, the build in one paragraph (each part and what it fixes), the punchline of the
   run-through, a subscribe line naming the channel, then `#shorts` + 4 hashtags.
5. **Tags**: ~20, comma separated, ready to paste: the main search phrases (English and, for Tamil videos, Tamil and
   Tanglish), each part's name, "how it works", "explained simply", the channel name.
6. Write title, description and tags to `renders/publish.md` (with the thumbnail and MP4 paths), and paste them in the
   final message, each in its own copyable block, with the thumbnail path.

The user's picks so far: Tamil cover "Bike எப்படி ஓடுது?" (everyday English words like Bike stay in English letters on
Tamil covers); English "HOW DOES A / BIKE RUN?" + "It starts with a firecracker!".
Offer one round of precise changes; re-render only what changed (cached voice lines cost nothing). Upload nothing.
In the final message, remind the user to compare the Short in **Studio → Insights → Advanced mode at 24 hours and
at 7 days** (views, engaged views, stayed to watch, average view, average viewed, net subs, Shorts-feed share, the
curve at 0:10 and 0:30). When they share them, fill the table in `data/notes.md` (`references/retention.md` section 9),
match the biggest early drop to its line in `data/transcript.md`, say which 7-day decision applies, and after a full
batch bring what worked across several uploads into `references/retention.md` sections 0 / 0a.

**The user edits the voice**:
- the whole file (re-recorded or spliced words): `SKILL/scripts/py SKILL/scripts/use_voice.py <proj> <their file>`;
- **one line** (their own clip for line N, 0-based as `capture.mjs check` prints it): `use_voice.py <proj> <clip> --line N`
  (silence trimmed, spliced into the current narration so earlier edits stay; the result is kept in data/user/).
Both re-time every line, beat and word, and rewrite `data/transcript.md`. English: then `words.py` again (exact word times for the subtitles). Compare the
clip's loudness with its neighbours (`ffmpeg -ss A -to B -i data/narration.wav -af ebur128 -f null -`). Then check →
cues → mix → video. Don't run voice.py again afterwards (it would replace their audio).

**The same video in the other language**: copy the project, translate the script **line for line** (same pills, beats,
parts and order, so every scene and sound still fits; `references/english.md`), voice it, show the audio and transcript
and wait for approval (section 2), then in
`shots.js` re-point every `w(n, i)` / `Wn(n, i)` to the word with the same meaning in the new line (the cylinder lands
on "strong", the lid on "close"), translate every word drawn in the world (sound words, chips, step tags), and check the
brand. `capture.mjs check` + a contact sheet, then the full QA.

## Never
Make a video under 2 minutes or over 3 minutes; skip the from-scratch build or the working run-through; use any voice
but Sarvam Aparna educational (`aparna_en_edtech`) unless the user asks; build anything before the user has approved the audio and its transcript; open with a greeting; add a like break; leave a stretch of over ~20 s with no new problem, question or big moment; open on anything but the title's object
doing something surprising; end with a subscribe line or a subscribe end card; put dashes or "..." in
the narration; show the key or the user's email anywhere; restyle the host or reuse his outfit on others; generate images
or video with AI; reuse the motorbike workshop for an unrelated topic; draw head effects behind the host or let his
body hide what he is doing; put subtitles on a Tamil video; create a project outside the YT_VIDEOS repo; put the channel banner, logo or name in the video; end without the thumbnail, title, description and tags; send a
thumbnail you haven't judged at phone-feed size; upload anywhere without being asked; copy another creator's script or frames; overwrite a user's
project without asking; ship a frame you haven't looked at.
