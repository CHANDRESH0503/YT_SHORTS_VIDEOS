---
name: stickman-explainer
description: Make narrated 2D explainer YouTube Shorts / Reels in English or Tamil (natural Tanglish), in the "build it one problem at a time" style. A simple base idea turns into the real thing on screen; each step shows a problem, then the one new part that fixes it. One continuous camera move in a world designed for the topic, ✗ / ✓ step pills and part callouts (word subtitles in English only), silent beats for big moments, polished 2D. The channel's fixed stickman acts and clowns inside the world. Fully in code: a free voice or the user's Sarvam AI key (Aparna Tamil, Ratan English), plus cover, title, description and tags. Use whenever the user gives a topic to explain as a short, asks for an explainer / "why does" / "how does X work" / science or general-knowledge short, mentions the stickman host or their explainer channel, or asks for a Tamil or Tanglish explainer video (தமிழ் விளக்க வீடியோ), even if they only give a topic and a language.
---

# Stickman Explainer

A finished vertical explainer short from a **topic + language (English or Tamil)**: script → approval → voice → one
continuous 2D world built piece by piece → sound and music → MP4. Everything is code: canvas drawing, headless Chrome,
ffmpeg, numpy sound. No AI images or video. `SKILL` = this folder. Projects live in `~/stickman-explainer/<short-name>/`
(or the folder the user is working in). The template (`SKILL/template/`) is a complete worked example of everything
below: **"பைக் எப்படி ஓடுது?" (How does a motorbike work?)** in Tamil, 32 lines, ~155 s. The same video was also made
in English ("How does a bike run?", see `references/english.md`).

**Two channels, one look.** Tamil videos are for **What's In - Tamil** ("What's" white + "In" glowing cyan + the orange
தமிழ் pill; its logo is the host popping out of an open box, `template/assets/logo.png`). English videos are for
**How is this** (the name alone, no pill, `template/assets/logo-en.png`). The brand follows `lang` automatically
(`CHANNELS` in `lib.js`; `"brand": {"name", "tag", "logo"}` in script.json overrides). The channel art (profile logo
800x800, banner 2560x1440 with everything inside YouTube's 1546x423 safe area) is in `SKILL/channel/`: edit
`brand.html`, then `node render.mjs` there. The old Tamil channel name "How is this தமிழ்" is retired: never use it.

## The style (measured from the reference channel the user picked)
The model is the "build it yourself" explainer: **a problem appears, one new part fixes it, then the next problem
appears**, until the real machine exists. Slow and clear; every viewer should follow it with the sound off.

| part | what happens |
|---|---|
| **Hook (0-3 s)** | The base idea doing something dramatic from the very first frame (a cracker going BOOM). One short line, then a **silent beat** so the moment plays on its own. No greeting, no channel intro. |
| **Base idea** | What the everyday thing does that matters ("the hot gas pushes hard in every direction"). |
| **Problem → fix chain** | The body of the video. Pattern per step: **"ஆனா / But" + the visible problem** (red ✗ pill) → **"சோ / So" + one new part** (green ✓ pill) → **"இது [name] / This is the [name]"** (callout on the part). Show the problem happening on screen before the fix arrives. |
| **Big moments** | Every bang, launch or reveal gets a `beat`: the narrator stops for 1-1.6 s and the viewer just watches. |
| **Ending** | "We started with a tiny cracker. Now the bike is ready!" (the finished thing works, the host rides it) + one subscribe line with the button tapped. No like break in the middle, no like / share / comment list. |

Pick the problems a 12-year-old would ask about, and **skip the deeply technical ones** (the motorbike skips timing
belts, carburettor detail, gears and the clutch). Usually 8-12 problem → fix steps; a build short lands at 100-170 s.
Clarity beats length, but never pad.

### The look
- **One world, one camera, no cuts.** The whole video is one place and one camera path: push in on a part, glide to
  the next thing, pull out to show the whole. A hard cut only when the scale changes completely (and then prefer a zoom
  through).
- **Design the world for the topic.** Never reuse the motorbike workshop by default: pick the place where the thing
  really lives and paint it (`buildDecor`): a garage / workshop for engines and vehicles, a kitchen for cooking and
  fridges, a bathroom for plumbing and soap, a lab bench for chemistry, a street for traffic lights, a sky / space scene
  for planets and planes, a farm field for plants and rain, a living room for TVs and phones. Fill it with 6-10 props
  that belong there (shelves, tools, jars, window light), blurred and dimmer so the subject stays the brightest thing,
  with the channel banner on its back wall. Name the setting in the script table's header so the user approves it.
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
it; `HOST.badgeOn: false`; the old sheet still shows a badge, host.js is right). The channel banner hangs on the back wall: the logo + the channel name, last word glowing cyan ("What's **In**" + the orange தமிழ் pill on Tamil videos, "How is **this**" on English ones) (`buildPoster()` in the template; no tagline under it), placed where the top-centre step pill never covers it.

## 0. First use on a computer
`bash SKILL/scripts/setup.sh` until it prints **All set** (Node 22+, ffmpeg, Chrome, a Python env in
`~/.stickman-explainer/venv`, the Kokoro English voice ~340 MB, Whisper small.en, and a Tamil voice test). Install anything
missing the free, official way; ask before anything that needs a password. Then `bash SKILL/scripts/selftest.sh` must
print **SELFTEST PASSED**. On Windows run the scripts in Git Bash.

## 1. Intake (one short message, only what's missing)
Needed: **topic** and **language** (`en` / `ta`). If either is missing, ask for both in one message, with the defaults
stated so "just go" works. Voices:
- **Tamil, the channel's voice: Sarvam AI "Aparna"** (`"tts": "sarvam"`, `"voice": "aparna_en_edtech"`, the clear teacher
  persona; the user approved it). Paid from the user's own Sarvam key (`SARVAM_API_KEY` in a `.env` in the project
  folder or a folder above it; never print, log or commit the key). Other Aparna personas: `aparna_en_companion`,
  `aparna_hi_customer`, `aparna_hi_kyc`.
- **English, the channel's voice: Sarvam AI "Ratan"**, `"voice": "ratan_hi_documentary"` (male, documentary style; the
  user picked it). Sarvam lists the Ratan personas under Hindi, but the language comes from `"lang": "en"` (en-IN) and
  he reads English clearly. Same key, same price. Other Ratan styles: `ratan_hi_social`, `ratan_hi_latenight_warm`.
- Free alternatives: Tamil `ta-IN-ValluvarNeural` / `ta-IN-PallaviNeural` (Microsoft Edge); English `am_puck` (Kokoro,
  local). `voice.py --list` shows all.
Don't ask anything else.

## 2. The script: write it, show it, wait for approval
First pick the **base idea** and the **problem → fix chain** (one new part per fix). Then write the whole narration and
show it on one screen as a table: line number, the spoken line, the pill (✗ / ✓ / ●), and the one-line picture
(what we see, what appears on which word, what the camera does, **what the host does**, and where a silent beat goes).

```
TITLE: பைக் எப்படி ஓடுது?   ·   Tamil · ~155 s · voice Sarvam aparna_en_edtech · WORLD: a warm garage workshop
BASE IDEA: a cracker blast · CHAIN: power wasted → cylinder → no way out → piston → only up/down → crank → one push only
→ petrol + air spray → intake valve → who lights it? → spark plug → weak bang → squeeze first → smoke stuck → exhaust valve
→ 4 steps → too hot → cooling fins → wheel is far → chain → bike ready
 0 HOOK  இந்த வெடி, எல்லா பைக்லயும் இருக்கு!   [host lights a cracker with a long incense stick · BEAT 1.6 s: BOOM, he's blown back, sooty]
 2 ✗ பவர் வேஸ்ட்   ஆனா அந்த பவர் எல்லாம், சுத்தி வேஸ்ட்டா போகுது.   [gas arrows fly off in every direction and fade]
 3 ✓ சிலிண்டர்     சோ, பட்டாசை ஒரு ஸ்ட்ராங்கான இரும்பு டப்பாக்குள்ள போட்டு மூடுவோம். இது சிலிண்டர்.   [cylinder drops in, he tosses a cracker in, lid slams]
 ...
30 ✓ பைக் ரெடி!   ஒரு சின்ன பட்டாசுல ஆரம்பிச்சோம். இப்போ, பைக் ரெடி!   [he rides; camera follows]
31 இது மாதிரி இன்னும் நிறைய பாக்க, சப்ஸ்கிரைப் பண்ணுங்க!   [subscribe button tapped on சப்ஸ்கிரைப்]
SOURCES: Britannica, Gasoline engine …; Britannica, Crankshaft …; HowStuffWorks, How Motorcycles Work …
```
Ask **"Approve, or tell me what to change?"** and stop. Apply every change and show the whole script again until they
approve. Do not build anything (and do not spend voice credit) before approval.

**Writing rules.**
- Slow and clear: short sentences, one idea each, connectors that carry the chain ("ஆனா", "சோ", "இப்போ" / "but", "so",
  "now"). Name each part with "இது [name]." / "This is the [name]." right after it appears.
- **No greeting, no "welcome back", no like break, no like / share / comment outro.** One subscribe line at the end.
- The hook is line 0, spoken from 0 s, ~5-6 Tamil words (under 3 s), followed by `"beat"`.
- Put `"beat": 1.0-1.6` on the line right before each big moment (the blast, the piston slam, the engine starting, the
  ride). The narrator goes silent; the picture carries it.
- **Punctuation drives the voice**: every line ends in `,` `.` `?` or `!`; commas where a speaker breathes. Never `-` `–`
  `—` or `...` in the narration (`voice.py` refuses them).
- Numbers as said ("நாலு ஸ்டெப்", "four steps").
- **Tamil is natural Tanglish** in Tamil script: read `references/tamil.md` before writing. **English**: read
  `references/english.md` (plain spoken English, the Ratan voice, the bike script as the model).
- Every fact checked against a reliable source (Britannica, NASA, university / government sites), listed under SOURCES.
  Simplify, but every step must be true. Original writing only; never copy another creator's script or frames.

## 3. Build (after approval)
1. `bash SKILL/scripts/new_video.sh <short-name>` → copies `SKILL/template/` (the motorbike, complete and working).
   **Read `SKILL/references/kit.md` in full** (world mode, camera, pills, callouts, FX, the acting host, the kit).
2. Write `script.json`: `lang`, `tts` / `voice` / `sarvam_model`, `captions: "off"` (Tamil; English gets subtitles), `lines` (each with `part`
   `hook | build | end`, `text`, `pill: ["x" | "ok" | "dot", "text"]`, `beat` where needed), the last line's
   `cta.subscribe` word index, `subscribeLabel` / `subscribedLabel`, `sources`.
3. Voice + timing:
   - **Sarvam (paid): first `SKILL/scripts/py SKILL/scripts/voice.py <proj> --cost`** and tell the user the price (list
     price, e.g. ~₹3.6 for a 155 s Tamil script on bulbul:v4-flash) unless they already approved spending on this
     script. Then `SKILL/scripts/py SKILL/scripts/voice.py <proj>`. Each line is cached in `data/tts/`: re-running after
     a timing change is free; only changed lines are paid again. Word times inside a line are placed by letters
     (~0.15 s), so key big moments to line starts / ends and beats.
   - **Sarvam English: `voice.py`, then `words.py`** (Whisper: exact word times, which the subtitles need), then
     **`check_voice.py <proj>`**: Whisper transcribes every line and flags any that doesn't say what the script says
     (a persona can rush a list: "Suck in, squeeze, bang" came out "Suck in, School, Ang"). Fix that line (full stops
     between list items slow it down), re-voice only it (~₹0.1, tell the user), check again.
   - Edge Tamil (free): `voice.py <proj>` only (exact word times). English Kokoro: `voice.py` then `words.py`.
   - No voice possible: `SKILL/scripts/py SKILL/scripts/estimate.py <proj>` (estimated timing, beats included); say so.
4. Rewrite `src/shots.js` for the topic, keeping its structure: the background world **designed for the topic**
   (`buildDecor` painted once and blurred, `background(t)` with parallax, `floor()`), the topic's object as **one function with one option per part**
   (`engine({ head, plug, crank, intake, exhaust, fins, fill… })`), the key moments (`Bt(i).s` for beats, `Wn(n, i)` for
   words), the camera path (`camPath` keys per line), the host's walk + per-line acting (`drawHost`), the callout list,
   and the sound cues. One `shot` with `camAt`, `bg`, `draw` (world units) and `ui` (screen space).
5. In the project: `node tools/capture.mjs check` (must print **CHECK OK**; warns if the hook's big moment is after 3 s)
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
- **Hook:** the first frame is already interesting; the bang lands before 3 s and plays during the silent beat.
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
- **Sound is half the video:** every visible action has its sound (kit.md, Sound); the beats are filled by the effect, not
  silence; booms hit harder than the voice, the idling engine stays under it; voice always clear.
Fix, re-render, re-check. Tell the user what you caught and fixed.

## 5. Deliver
Give the MP4 path and a phone copy to watch (`ffmpeg -i in.mp4 -vf scale=720:-2 -c:v libx264 -crf 26 -c:a aac -b:a 128k
-movflags +faststart phone.mp4`, ~25 MB). When asked, the upload pack, in the video's language:
- **Cover** (1080x1920, < 2 MB): `node tools/capture.mjs thumb <t> "<title line 1>" "<title line 2>" "<hook tag>"
  renders/thumbnail.jpg`: the frame at t without subtitles, shifted down under a white + big yellow title, a red tilted
  hook tag and the channel badge (logo + name from the channel of `lang`) (`--shift=N` moves the frame). Pick the most dramatic frame with the host fully in view
  and his reaction readable (the big BOOM with the scared host). Look at it before sending. The user's picks so far:
  Tamil "Bike எப்படி ஓடுது?" (everyday English words like Bike stay in English letters on Tamil covers); English
  "HOW DOES A / BIKE RUN?" + "It starts with a firecracker!".
- **Title** (< 70 characters): the question + 1-2 emoji + the hook ("How Does a Bike Actually Run? 🏍️💥 It Starts With
  a Firecracker!").
- **Description**: one hook sentence, the chain in one paragraph (each part and what it fixes), the punchline, a subscribe
  line naming the channel, then `#shorts` + 4 hashtags.
- **Tags**: ~20, comma separated, ready to paste: the main search phrases, each part's name, "explained simply", the
  channel name.
Offer one round of precise changes; re-render only what changed (cached voice lines cost nothing). Upload nothing.

**The user edits the voice**:
- the whole file (re-recorded or spliced words): `SKILL/scripts/py SKILL/scripts/use_voice.py <proj> <their file>`;
- **one line** (their own clip for line N, 0-based as `capture.mjs check` prints it): `use_voice.py <proj> <clip> --line N`
  (silence trimmed, spliced into the current narration so earlier edits stay; the result is kept in data/user/).
Both re-time every line, beat and word. English: then `words.py` again (exact word times for the subtitles). Compare the
clip's loudness with its neighbours (`ffmpeg -ss A -to B -i data/narration.wav -af ebur128 -f null -`). Then check →
cues → mix → video. Don't run voice.py again afterwards (it would replace their audio).

**The same video in the other language**: copy the project, translate the script **line for line** (same pills, beats,
parts and order, so every scene and sound still fits; `references/english.md`), show it for approval, voice it, then in
`shots.js` re-point every `w(n, i)` / `Wn(n, i)` to the word with the same meaning in the new line (the cylinder lands
on "strong", the lid on "close"), translate every word drawn in the world (sound words, chips, step tags), and check the
brand. `capture.mjs check` + a contact sheet, then the full QA.

## Never
Build or spend voice credit before the script is approved (re-voicing one broken line costs ~₹0.1: say so); open with a greeting; add a like break; put dashes or "..." in
the narration; show the key or the user's email anywhere; restyle the host or reuse his outfit on others; generate images
or video with AI; reuse the motorbike workshop for an unrelated topic; draw head effects behind the host or let his
body hide what he is doing; put subtitles on a Tamil video; upload anywhere without being asked; copy another creator's script or frames; overwrite a user's
project without asking; ship a frame you haven't looked at.
