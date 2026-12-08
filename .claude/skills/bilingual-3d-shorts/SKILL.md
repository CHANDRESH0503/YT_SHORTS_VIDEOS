---
name: bilingual-3d-shorts
description: >-
  Turn a one-line idea into two production-ready 35-90s vertical 3D explainer YouTube Shorts, one in English and one in Tamil, each with its own voiceover and burned-in word-synced captions (plus SRTs). It researches the topic, writes a curiosity-loop script, transcreates it into spoken Tamil, generates 3D keyframes, writes a free image-to-video prompt pack, and renders and QA-checks both videos. Use when the user gives a short idea, question or topic and wants a Short, Reel or 3D explainer video made from it, says "make a short about …", or asks to continue an existing short project. Also plans long-form videos (4-12 min, 16:9, chapters): use it when the user asks for a long video, a full-length or 10-minute video, a documentary or a video essay.
---

# Bilingual 3D Explainer Shorts (EN + TA)

One line in, two finished 9:16 Shorts (35-90 s, **hard cap 90 s**) out: `final/<slug>_en.mp4` and `final/<slug>_ta.mp4`, plus SRTs, thumbnails and metadata.
The look follows `YT_VIDEOS/References/`: realistic game-engine 3D, teal/cyan grade, an always-moving camera, 2-3s shots,
whip/zoom transitions, glowing number/icon overlays, and 2-3 word white captions.
**Budget is $0.** Shots come from three visual sources: code-built 3D (Claude), **code animation** (Claude: layered Canvas illustration, code-animation-direction skill)
and Nano Banana (you make the stills in the Gemini app / AI Studio, free, from a prompt sheet), narration can come from recorded takes or the configured voice provider, hero clips come from free web tools
(added by the user by hand), and Remotion renders.

Paths: `SK=YT_VIDEOS/.claude/skills/bilingual-3d-shorts`, scripts in `$SK/scripts` (run them with `python3`, cwd = scripts),
projects in `YT_VIDEOS/projects/<slug>/`. Read these when you reach the step that needs them:
`references/script-playbook.md`, `references/style-guide.md`, `references/prompt-library.md`,
`references/voice-and-captions.md`, `references/free-video-tiers.md`, `references/qa-checklist.md`.
`references/learnings.md` is the feedback-loop log of lessons from past Shorts: read it at Stage 0, update it at Stage 9.

## Invocation
- `/bilingual-3d-shorts <one-line idea>` starts a new project.
- `/bilingual-3d-shorts continue <slug>` resumes. Run `python3 project.py status <slug>` and continue from the first incomplete stage
  (`anim_renders_missing` lists anim shots that still need `anim.py --export`).
  If every stage is done but `projects/<slug>/retro.md` is missing, run Stage 9.
- `/bilingual-3d-shorts long <idea> [minutes]` (or any request for a video over ~3 min) starts a **long-form** project: see
  "Long-form mode" below. `continue <slug>` on a project with `outline.json` resumes there too.
- `/bilingual-3d-shorts doctor` runs `python3 doctor.py --tamil`, then view `$SK/qa_tamil_test.png` and check the Tamil shaping.

## Stage 0: Preflight (each new project)
Run `python3 doctor.py`. If disk, Remotion, the voice provider in use (the Sarvam key by default; edge-tts or the ElevenLabs key if switched) or the SFX kit FAILs, stop and tell the user the exact fix.
Never print or echo the contents of `.env`.
**Audio assets** (`assets/DOWNLOADS.md` says what the user downloads and where):
- If `assets/sfx/incoming/` has files named like the kit (`whoosh`, `whoosh2`, `pop`, `riser`, `impact`, `ding`), convert each one:
  `ffmpeg -y -i assets/sfx/incoming/<name>.<ext> -ac 2 -ar 48000 assets/sfx/<name>.wav`, then delete the incoming file.
- If `assets/luts/*.cube`, `assets/sfx/ambience/` or `assets/music/stingers/` are missing, run `python3 make_luts.py` and
  `python3 sfx.py` (both free, no downloads; sfx.py only fills gaps).
- If `assets/music/<mood>/` folders are all empty, tell the user once: "no music yet, the video will be voice + SFX only;
  see assets/DOWNLOADS.md". Don't block.
Then read `references/learnings.md` and apply every lesson that fits this project (prompt fixes, pacing, visual-source choices,
user preferences). At Gate 1, add one line saying which past lessons you applied.

## Stage 1: Research and angle
1. `python3 project.py init "<idea>"` → slug.
2. Research the idea following script-playbook §1. Use WebSearch in standard mode, sending parallel queries in one turn:
   the mechanism, surprising numbers, the misconception, and recent findings.
3. Write `research.md`: the chosen angle and why, 5-8 facts each with a source URL, the misconception, a visual inventory, and accuracy flags.
   Research until you can explain the **mechanism**, not just the facts: write a draft explanation spine (script-playbook §2b:
   question, one-sentence answer, 3-5 cause → effect steps, one everyday analogy, the terms to define).
4. Improve the user's line into a sharper hook. Note in research.md how the original line was improved.

## Stage 2: Script → `beats.json`
Write `beats.json` following script-playbook §2, §2b and §4 and style-guide (shot grammar, camera moves, overlays):
- **Narrative style (§2b, required):** fill the `explainer` spine first, then write each mechanism beat as What → Why → So.
  Define every technical term in the sentence it first appears, say the analogy at the hardest step, bridge each beat to the last,
  and make the payoff restate the answer. The test: from the narration alone, a viewer could explain it to a friend.
- **The first 2-4 seconds (script-playbook §2c, required):** the three-layer hook. Frame 0 is the most extreme image, already
  moving; the spoken hook is ≤ 9 words and finished by 3 s (both languages); `hook_text` {en, ta} is a 3-6 word on-screen title
  shown from frame 0 that adds the stakes or the question; the hook beat has 2 shots so the first cut lands by ~1.5 s. Write 3
  `hook_options` with different formulas and pick the strongest. No warm-up openers ("Did you know", "In this video", …).
  **Frame 0 is the cover** in the swipe feed (§2c): bright, already moving, the hook title readable on the first frame, the
  voice in by 0.5 s, and the extreme moment (the consequence), not the calm object. `hook_text` is a question or claim, never a poetic title.
- **Retention format (§2c):** second person, escalate every beat, a re-hook (a twist or question that comes out of the story, not a stock phrase) every
  ~10-15 s, one close-up sound moment per mechanism beat, a loop ending that echoes the hook, and a `music_mood`.
- **Narration flow (§2d, required):** write the whole narration as one paragraph and read it aloud before splitting it into
  beats. Every beat follows from the last one (cause, contrast or a carried noun), no fragments, no new character without an introduction, no ALL-CAPS,
  sentences of 8-18 words that run into each other. The voice is one take, so the text decides whether it flows.
- **Storytelling continuity (§2e, required):** write the 5-line "but / so" story line in research.md first; keep the hook's
  subject on stage every ~2 beats; at most one stock signpost ("here's the catch", "then comes the shock"…); set up every
  referent before the reveal; no two beats opening with the same word; one payoff, said once. Run the listener test before Gate 1.
- **Length (§2): 35-90 s, hard cap 90 s** including the end card. Use the shortest length that explains the idea fully (most land
  45-70 s); never pad. Scale beats and shots with length (§2 table: ~45 s → 6-9 beats, 14-20 shots; ~90 s → 10-13 beats,
  26-33 shots), always a new picture every 2-3 s, hook first, payoff last, at least one twist, ~1 in 3 shots `hero`.
- English narration 100-230 words (≈ 2.6 words/s). Write the Tamil narration per beat as a **transcreation** (§3), not a translation.
- Each shot needs a concrete `scene`, `asset_refs`, a `camera_move` (never the same one twice in a row) and `lighting_camera`.
  Hero shots also need a `motion_prompt`. Add 4-7 `overlay`s with triggers that appear in both languages.
**Visual source decision (required):** before validating, score every shot against `references/visual-source-decision.md` and pick
one of three sources. Set `"source": "code3d" | "anim" | "nano"` and a one-line `source_reason` on every shot, plus a top-level
`visual_plan` {mode: code3d|anim|nano|hybrid, reason}.
- `code3d`: precision, process and geometric subjects (custom three.js scenes).
- `anim`: stories, people, places, legends, atmosphere and motion graphics, drawn as layered Canvas illustration with the
  [code-animation-direction skill](../code-animation-direction/SKILL.md) (one project art kit per video). The only
  code-drawn animation style in this pipeline (faceless-shorts was removed on 2026-11-30).
- `nano`: anything that must look photoreal. A realistic (photoreal) person, face, animal, food or landscape is always `nano`.
Keep code3d + anim within the build budget. If code3d or anim shots are few (1-2), use nano instead.
**Look and sound fields (required for quality):**
- `visual_plan.grade`: one colour grade for the whole video: `teal` | `warm-sunlit` | `night` | `neutral` (`config.grade_presets`).
  If you leave it out, timeline.py picks it from `config.grade_by_mode` (anim → neutral, otherwise teal).
- `cast` when any shot is anim (each character's colours, read from `src/cast.js`): `{"hero": {"skin", "shirt", "pants", "shoes", "hair", "iris"}}`, the same person in every shot.
- `music_mood`, and on one shot per mechanism beat `"sfx": [{"name": "crack", "trigger": {"en": "…", "ta": "…"}}]`.
  The name is a file in `assets/sfx/foley/` (assets/DOWNLOADS.md); the sound lands on the trigger word.
  Layer 2-3 sounds in each mechanism beat (style-guide §Sound design: ≥ 3 deliberate sounds per 10 s).
- `ambience` (room-tone bed, top level or per beat when the set changes) and, when the story turns, `music_cues`
  (switch mood / stinger on the payoff; the drop before the twist is automatic). script-playbook §4.
- **Numbers on screen:** every number the narration states gets an infographic overlay (`counter`, `gauge`, `compare`,
  `scale`; `pin` to point at a part of a code-rendered 3D object). style-guide §Overlays.
- Code-rendered hero events: `event_sec`, and on 1-2 of them `ramp` (slow motion) or `focus_pull` (rack focus).
Then run `python3 project.py validate <slug>`. Fix every error and re-run until `ok: true`. Resolve warnings unless there is a reason not to;
the hook (§2c), flow (§2d) and continuity (§2e) warnings always get fixed, by rewriting the story, never by gluing a connector word onto the line, since they are what makes viewers scroll away or hear a choppy voice.

### GATE 1: script approval (stop and wait)
Show the user:
- the improved hook, the 3 `hook_options` it beat, and the `hook_text` on-screen title, with the estimated second the spoken hook ends
- the **comment question** (`comment_prompt` en/ta, script-playbook §2f) that closes the video and goes on the end card
- the **explanation spine** (question, one-sentence answer, chain, analogy, defined terms; it heads `script_en.txt`)
- the 5-line "but / so" story line (§2e.1), then both scripts beat by beat (from `script_en.txt` and `script_ta.txt`), after passing the §2d read-aloud test and the §2e listener test
- the estimated seconds per language (≤ 90) and where the re-hooks land
- the voice provider per language and how many characters the voices will use (Sarvam, the default, spends prepaid credits:
  ~₹2 per 1,000 chars + speech-to-text; the edge voice is free with no limit; ElevenLabs: against `python3 voice.py credits`)
- 2-3 key sources
- the `music_mood`, and which track it will use (or that the folder is empty)
- the **visual plan**: mode, which shots are code-built 3D, which are code animation (anim), and which you make in Nano Banana (with counts), and the one-line reason

Ask for approval or edits. **Do not spend credits before approval.**

## Stage 3: Keyframes (code-built 3D and code animation first, then Nano Banana)
**3a. Code-built shots** (`source: code3d`): Claude builds these as three.js + Remotion scenes and renders each to
`clips/Sxx.mp4` (5s) plus `keyframes/Sxx.png`. Reference: `projects/how-a-7-segment-display-works/scenes3d/`.

**3a-2. Code-animation shots** (`source: anim`), drawn by Claude on the Canvas engine of the
[code-animation-direction skill](../code-animation-direction/SKILL.md) (skip if there are none):
1. Read that skill's SKILL.md and `references/production-guide.md` in full. The engine needs Node 22+ and a Chrome (`doctor.py`
   shows "code-animation engine ... ready", using Remotion's Chrome for Testing when Chrome isn't installed).
2. `python3 anim.py <slug>` copies the engine to `projects/<slug>/anim/` (once) and gives every anim shot a silent, caption-free
   5 s slot. It prints the slot list (`L(k) = Sxx: scene`) and writes `anim/slots.json`, `src/slots.js` and `src/cast.js`.
   **Time the shots to the real cut first:** run Stage 5 (voices) now, then run `timeline.py` on a scratchpad copy of the project
   (beats.json, audio, brand, plus placeholder `keyframes/Sxx.png`) and read each shot's real length (often 1.1-4.6 s, not 5 s)
   and where its trigger words land. Every clip plays from its frame 0 at the shot's start, so the key action must happen
   within the shot's real length. Triggers often land in the neighbouring shot (shots split a beat evenly), so make events
   continuous rather than a single hit.
3. Grow the project art kit `anim/src/art.js` (the engine ships a starter: sky, weather, water, a parametric figure with poses
   and face controls, set pieces, light, finish) and write `anim/src/shots.js`: one `shot('Sxx', (lt, t) => {...})` per slot,
   a linear `camera()` over the whole shot (~0.3 zoom change, so polish doesn't flag it static) and `layer()` parallax.
   Build **one representative shot first** and look at it before the rest. Follow the shot's `scene` and `camera_move`; don't
   draw captions or text pills over the lower third (Remotion adds captions and overlays). Never use canvas `ctx.filter`:
   it deadlocks the export.
   **Safe zone for the first shot:** keep its subject between y ≈ 700 and y ≈ 1250 of the 1920-px clip. The hook title band
   (around 22% height) plus Remotion's own ~10% push-in hide anything higher, and captions sit at 70%.
   **Film and motion:** use the skill's [motion guide](../code-animation-direction/references/realistic-motion.md) for weight,
   contact and follow-through.
4. `python3 anim.py <slug> --check` (must print CHECK OK). Iterate on single frames with
   `node tools/capture.mjs frames review/f "<t>"` inside `anim/` (slot k starts at 0.5 + 5k s), and look at them.
5. `caffeinate -dims python3 anim.py <slug> --export --mb 4 --only Sxx` renders shots to `clips/Sxx.mp4` (5 s, 1080x1920, 30 fps)
   + `keyframes/Sxx.png` with real motion blur (~30-75 s per shot). Export one shot per call so a hang costs one shot; drop
   `--mb` for quick drafts.

**3b. Nano Banana shots** (`source: nano`), made by the user (skip this if there are none):
1. Run `python3 keyframes.py <slug>`. It writes `keyframes/NANO_BANANA.md`: one ready-to-paste prompt per asset reference sheet and per
   nano shot (code3d and anim shots are listed as "skip"), with the exact filename and which reference image to upload. Give the user the path.
2. **Wait for the user** to drop the frames in. Never call an image API.
3. When the user says `continue <slug>`, run `python3 keyframes.py <slug> --check`. It renames loose names (`s1.png`, `S01 (1).jpg`),
   centre-crops to 9:16, normalises to a 1404x2496 PNG (1.3x, lanczos + light sharpen, so push-ins stay crisp; originals kept in `keyframes/originals/`), flags low-resolution frames and builds
   `qa/keyframes_sheet.jpg` across all sources. It exits non-zero while any nano frame is missing or any code3d or anim shot is unrendered.
4. View the contact sheet. Flag clear failures with a fix for that shot's prompt: text or letters in the image, a visible watermark,
   broken anatomy, the wrong subject, a mismatched world, a frame that lost its subject in the 9:16 crop, or a look that clashes with the 3D
   or anim shots. For anim shots, also check: one visual mode per shot, props move with what holds them, the same character
   proportions and palette in every shot, nothing in the caption zone.

### GATE 2: look approval (stop and wait)
Show the contact sheet path and your notes. Ask which shots to redo, if any. The user replaces `keyframes/Sxx.png` and you re-run `--check`.

## Stage 4: Prompt pack (hybrid clips)
Run `python3 prompt_pack.py <slug>` (code3d and anim shots are skipped because they already have clips). Give the user the path of `prompt_pack.md` and a short summary of the steps: which hero shots
need clips, which free tools to use (free-video-tiers.md), and the exact filenames.

### GATE 3 (optional)
The user either generates clips and says `continue <slug>`, or says skip, in which case every shot is animated as 2.5D.
Do not wait idle. If the user says skip, or wants a preview first, go straight on to Stage 5.
Clips can be added later and only Stages 6-7 need re-running.

## Stage 5: Voices
Use [natural bilingual narration](references/voice-and-captions.md#natural-bilingual-narration) to audition, direct, lock, and review both takes.
For a recorded or manually assembled take, provide the same audio and timing files before running the timeline stage.

`python3 voice.py render <slug>` renders both languages with the configured provider: **Sarvam** by default
(en `girish_en_documentary`, ta `vijay_ta_narration`, config `voice.sarvam`), or `--provider edge|elevenlabs` for one run.
Sarvam gives no timings itself: voice.py times each word with Sarvam speech-to-text and records `"timing": "stt"`.
If Sarvam fails for credits (HTTP 402/403), tell the user and offer the free edge voice
(audition first: `voice.py sample "<line>" --lang ta --provider edge --out /tmp/x.mp3`).
- If a language comes back `in_range: false` and is too long even after the automatic atempo: shorten that language's narration in
  beats.json, re-validate, and re-render only that language with `--lang ta --force`. Tell the user that this spends credits.
- If it is too short (<40s), add one concrete fact line to a mechanism beat and re-render that language.
- Listen-proxy check: read `audio/<lang>/words.json`. Every beat has words, and timings are monotonic.
- **Flow and hook check:** voice.py prints `hook_end_sec` and a WARN for every pause over `flow.max_gap_sec` (0.7 s). A hook
  that ends after 4 s, or a stall in the middle of an idea, means the text needs fixing: join or cut the words in beats.json and
  re-render that language (it spends credits, so tell the user). Never render per beat or per sentence: one take per language.

## Stage 6: Timeline and render
1. `python3 timeline.py <slug>`. The longest shot must be ≤3s and every hero clip present must show up in `clip_segments`.
   Music comes from `assets/music/<music_mood>/` (first file, or the exact `beats.music`) and is ducked under the voice
   automatically (`audio.music_duck`). The printed summary shows `grade`, `music` and the number of `foley` sounds placed;
   if `music` is null or a WARN lists missing foley files, tell the user which files to add (assets/DOWNLOADS.md).
2. Optional fast draft: `python3 render.py <slug> --preview`. Extract 2-3 frames with ffmpeg and view them.
   Every video ends with the **channel end card** (`config.json → end_card`, ~3s after the last word): that language's channel
   logo (`YT_VIDEOS/brand/icon_en.png` → How is this, `brand/icon_ta.png` → How is this - Tamil), the channel name, an animated
   "Subscribe" button and the viewer's **comment question** (`beats.comment_prompt`, just spoken as the last line) in a comment bubble.
   It adds no extra voice credits and its length is already in the duration budget. Never skip it.
3. **Deep Polish (Stage 6b, required):** `python3 render.py <slug> --preview`, then `python3 polish.py <slug>`. Read
   `qa/polish_<lang>.md` and view `qa/polish_sheet_<lang>.jpg` (before/after every cut). Fix every HIGH and the real MED
   items (static or washed-out shots: re-export with `anim.py --export --only Sxx`; thin sound: add foley / ambience;
   a number with nothing on screen: add an infographic), re-run timeline.py, and repeat once. Say at Gate 4 what was left and why.
4. `python3 render.py <slug>` renders both languages at 1080x1920, normalizes loudness, and writes the SRTs and thumbnails. It takes a few minutes per language on an M4.

## Stage 7: QA and delivery
1. Run `python3 qa.py <slug>` (it also FAILs if the channel end card is missing). Fix any FAIL (re-run the relevant stage) before delivering.
2. View `qa/contact_en.jpg`, `qa/contact_ta.jpg` and `qa/reference_sheet.jpg`, and go through the visual checklist in qa-checklist.md.
   Especially check that the Tamil glyphs are intact.
   Also run the explanation check: listen to each language once and confirm the "why" in every mechanism beat is audible, not lost to fast pacing.
   Then the **muted 3-second test** (qa-checklist): frames 0-3s alone (picture + hook title) must make you curious. If not, fix
   shot 1 or `hook_text` before delivering. qa.py FAILs if the spoken hook ends after 4 s or the hook title is missing at frame 0,
   and WARNs on a dark frame 0, a static first 0.5 s or a first word after 0.5 s: fix those, they are what the swipe reacts to.
   Also listen once end to end for **flow**: the voice never stalls, every beat follows from the one before.
3. Run Stage 8 below before Gate 4. It replaces the old hand-written `metadata_<lang>.md`.
4. **GATE 4.** Show the final paths (videos, SRTs, `thumbnail_<lang>.jpg` (9:16, the one to upload), `qa/thumb_grid.png`, `publish_<lang>.md`), the chosen titles, QA results, a one-line summary of anything you could not verify, and the remaining ElevenLabs credits when ElevenLabs was used.
   Also ask: "Anything you'd want done differently next time?" (optional, feeds Stage 9).
   Never upload or publish anything. The user publishes.

## Stage 8: Publish kit (after QA passes)
Invoke the **shorts-publish-kit** skill for `<slug>`, or follow `../shorts-publish-kit/SKILL.md` directly. It produces branded
thumbnails, titles, descriptions, tags and hashtags for both channels: English → **How is this**, Tamil → **How is this - Tamil**.
Its files are `final/thumbnail_<lang>.jpg` (9:16), `final/thumbnail_<lang>_16x9.jpg` (16:9) and `final/publish_<lang>.md`.
Only start it once `qa.py` has no FAIL.

## Stage 9: Feedback loop (last step of every project, after Gate 4)
This makes every Short better than the last one. Do it even when the project went smoothly.
1. **Collect** what this project taught, from the whole session and the project files: user edits and rejections at Gates 1-4,
   keyframes redone (and the prompt fix that worked), QA FAILs and their fixes, voice re-renders for length, render or timeline errors,
   free-tool failures and workarounds, things the user praised, and the user's answer to the Gate 4 question.
2. **Filter.** Keep a lesson only if it is reusable on another topic, verified in this project, and not already a rule.
   Drop topic-specific facts.
3. **Write `projects/<slug>/retro.md`:** what went well, what cost retries (with the root cause), and the lessons kept.
   This file also marks Stage 9 as done.
4. **Update the skill:**
   - Add each kept lesson to the right section of `references/learnings.md` in its line format. Refine an existing line instead of duplicating it.
   - If a lesson is firm (it happened twice or more, or the user stated it as a rule), promote it: edit the reference file it belongs to
     (prompt-library, style-guide, script-playbook, voice-and-captions, qa-checklist, visual-source-decision, or this SKILL.md),
     and leave a `→ promoted to …` pointer in learnings.md.
   - Publish-kit lessons (thumbnails, titles, SEO) go in learnings.md "Publish kit" and, when firm, in `../shorts-publish-kit/references/seo-playbook.md`.
   - Lessons that need a **script/code change** are not applied silently: list them for the user as proposals and change code only if they approve.
   - Never weaken a Hard rule through a lesson.
5. **Retention follow-up (optional, after publishing):** ask the user for each language's **Viewed vs. Swiped Away** %
   (Studio → Content → the Short → Analytics) and, if they have it, the retention curve. Log `VVSA en/ta` with the hook formula,
   `hook_text` and frame-0 description in learnings.md "Hooks", so the hook that keeps the most viewers can be seen over time
   (≥ 70% good, < 60% the opening needs work: script-playbook §2c). For a curve (or drop-off seconds), map each big drop to its
   beat and shot via `timeline_<lang>.json` (segment `from`/`dur` ÷ fps), find the cause (slow shot, weak line, late picture
   change) and add the lesson to `references/learnings.md`.
6. **Report** to the user in 3-6 lines: the lessons added or refined, any rule promoted (file and section), and any code changes proposed.

## Long-form mode (4-12 min videos)
For an all-code landscape film, use [code-animation-long](../code-animation-long/SKILL.md) for the render and QA path. The planning stages below also apply.

For a long video, read `references/long-form-playbook.md` in full first. It has the teardown of the reference video, the
research, the structure template and the `outline.json` format. A long video is **planned before it is scripted**: chapters, time
budget, open loops, re-hooks, recurring cast and sets, and the voice-credit budget are agreed at Gate L, then `beats.json` is
written chapter by chapter. Limits come from `config.json → long_form` (applied by `fmt_cfg` whenever `"format": "long"`).
Stage 0 (preflight, learnings) is the same.

**L1. Research (deeper than a Short).** `python3 project.py init "<idea>" --long --minutes <4-12>` (default 9) writes `outline.json`, a
skeleton whose chapter seconds already add up to the target. Research per script-playbook §1, but aim for **15-25 sourced facts**,
a dated **timeline of events**, the **people** (role, want, obstacle), the **turns** (each "but / therefore"), 3-6 **numbers to make
concrete** (per person, in everyday objects) and an **everyday analogy for each hard idea**. Write `research.md` with sources.
Pick the length the story needs. Never pad to reach 8:00 for mid-roll.

**L2. Outline → `outline.json`** (playbook §3, §7): the cold open (most dramatic moment, stakes, dramatic irony, the central question),
3-7 chapters (2-5 word card title, goal, but/therefore turn, analogy, re-hooks, numbers, skits, sets, cliffhanger, est_sec),
the midpoint twist (35-70 %), open loops (each closed in a later chapter), the ending (resolution, what it means for the viewer,
callback to the cold-open image, final line), the recurring cast/sets/motifs, the visual plan (playbook §4, usually anim
illustration + anim maps + a few nano heroes) and 2-3 Shorts cut-downs.
Run `python3 project.py plan <slug>` until `ok: true`. It writes `plan.md`: chapter map, re-hook map, estimated YouTube chapters,
mid-roll break points (8:00+), the production budget (words, shots, sets, voice characters per language), and the warnings.

### GATE L: outline approval (stop and wait)
Show `plan.md`: the working title and promise, the cold open, the chapter map with each turn and cliffhanger, the midpoint twist,
the ending callback, the re-hook gaps, the visual plan and the **budget**. The budget names the voice provider per language. With Sarvam (default) it
shows the characters and the rough credit cost (~₹2 per 1,000 chars + ~₹0.5 per minute of speech-to-text); long scripts are
split into ≤ 2,400-char requests at sentence ends automatically. With ElevenLabs it must show the characters against the
free month and the 10,000-per-request cap. The edge voice stays the free fallback (no length limit, one take of 10+ min tested).
Ask for approval or edits. Write no `beats.json` and spend no credits before approval.

**L3. Script → `beats.json`** (playbook §8) with `"format": "long"`. Every beat has `"chapter"`, and the first beat of each chapter
has a `chapter_card` {en, ta}. Write it **one chapter at a time** against the outline: the cold open's first line is the hook
beat (≤ 18 words, ≤ 6 s), every chapter opens on its card and ends on its cliffhanger, and there is a re-hook every ≤ 75-90 s.
All Short rules apply (§2b explanation, §2c no warm-up, §2d flow, numbers on screen, the Tamil transcreation).
`python3 project.py validate <slug>` also checks the beats against the outline (order, chapter cards, ±35 % of each chapter's
seconds, the character caps). Then **Gate 1** as usual, showing the script chapter by chapter.

**After Gate 1.** Stages 3-7 run the same way with the long-form limits (shots up to 6 s; voice, timeline and QA duration 4-12 min).
After the voices, re-run `project.py plan <slug>`: it writes `final/chapters_<lang>.txt` from the real audio, for the video description.
Stage 9 also records long-form lessons in learnings.md under their own heading.

**Shared hybrid long-form path gaps.** The separate all-code renderer above supplies landscape visuals, code cards and bilingual chapter timing. The generic mixed-source workflow still has these gaps:
- a 16:9 render path. Remotion's composition, captions and overlays, `keyframes.py` (9:16 crop) and the anim 5 s 1080x1920
  slots are all portrait today, and `qa.py` checks `video.width/height`.
- chapter cards, black text cards and date/place tags drawn by `timeline.py`. Today `chapter_card` is only printed in `script_<lang>.txt`.
- a long-form publish kit (16:9 thumbnail, chapters in the description).

## Hard rules
- Requests for a Short in this workspace go through this pipeline (EN + TA). Code-drawn animation is always the `anim` source
  (code-animation-direction); the faceless-shorts styles were removed and are not used.
- $0: never call paid APIs or add paid services. The one exception is Sarvam TTS + speech-to-text for narration, which the user
  set up and chose on 2026-12-03 (prepaid credits, key in `.env`). If a free source fails, report it and offer the manual drop-in path.
- No real people's likenesses, celebrities, logos, brand names, or another creator's name or branding, in prompts, titles or metadata.
- Facts must trace to research.md sources. Medical and safety topics are explanatory only.
- Sarvam narration needs no credit line. Free-tier ElevenLabs output is non-commercial and needs attribution. Remind the user at Gate 4 if they mention monetizing.
  The edge voice is an unofficial route with unclear commercial terms. No provider that needs a billing account (the user
  can't have one; Google Cloud TTS was dropped for that).
- Keep `.env` secret. Never paste keys into chat, logs or URLs.
