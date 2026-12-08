---
name: animated-story-docs
description: Make long-form (8-20 min, 16:9) AI-illustrated, animated, narrated YouTube documentaries in the style of "The ENTIRE History of X in N Minutes", mythology question videos ("Why didn't Parashurama kill Ravana?") and cartoon biographies of people or companies. It researches the topic, writes a retention-driven script, splits it into ~3.5 s shots, writes consistent-character Nano Banana image prompts and image-to-video prompts for free tools, renders the narration, and builds the film with camera moves, atmosphere effects, explainer boards, name cards, captions, music and sfx, then QA-checks and writes the publish kit. Use when the user asks for an AI animated video, an animated documentary, a cartoon or illustrated history or biography, a mythology explainer, a video like Thrones And Riddles, CEOzoned or Genius History, or "the entire history of …". Prefer it over bilingual-3d-shorts' long-form mode whenever the video should be AI-illustrated story art rather than code-built 3D or motion graphics.
---

# Animated story documentaries

One idea in, one finished 16:9 film out: `projects/<slug>/final/<slug>.mp4` (1920x1080, 30 fps, -14 LUFS), plus
`captions.srt` and `publish.md`. The production model comes from three reference videos that were watched in full and
measured (`references/reference-teardown.md`): a new AI-illustrated picture every ~3.5 s; recurring, on-model characters
and sets; real image-to-video motion on the key shots; one narrator take; and the edit cut to the voice.

**No new spend, no billing account.** Stills are made by the user in **Adobe Firefly with Nano Banana Pro** (unlimited on
their Adobe plan) from the prompt sheet; clips are made by the user in Firefly's image-to-video (if their plan covers it)
or free image-to-video tools (`config.json → tools`); Claude writes, voices (Sarvam TTS by default; edge-tts free fallback; ElevenLabs free tier), animates,
mixes and renders locally. Never call an image or video API from code.

Paths: `SK=YT_VIDEOS/.claude/skills/animated-story-docs`; run scripts as `python3 <script>.py` with cwd `$SK/scripts`.
Projects live in `YT_VIDEOS/projects/<slug>/` (every `<slug>` argument also takes an absolute path, so test on a
scratchpad copy). The SFX and music kit, the Sarvam voice code (`tts_providers.py`) and the ElevenLabs key are shared with `bilingual-3d-shorts`.
References (read each at the stage that names it): `reference-teardown.md`, `style-presets.md`, `script-playbook.md`,
`script-format.md`, `visuals-guide.md`, `audio-and-qa.md`, `learnings.md`.

## Invocation
- `/animated-story-docs <idea> [style] [minutes]` starts a project. `continue <slug>` resumes: run
  `python3 doc.py status <slug>` and go on from its `next:` line.
- Styles: `epic-myth` (myths, legends, "why didn't X…"), `doodle-biz` (people, companies, money, funny biographies),
  `ink-chronicle` (countries, empires, eras). If the user doesn't say, pick the best fit and say why at Gate 1.

## Stage 0: Preflight
`python3 doctor.py`. Stop on any FAIL except disk, which you report with how much a render of this length needs
(≈ 36 MB per minute, `audio-and-qa.md §Disk`). Read `references/learnings.md` and apply what fits.

## Stage 1: Research
1. `python3 doc.py init "<idea>" --style <style> --minutes <n>` → slug, project folders, `script.json` skeleton, `research.md`.
2. Research per `script-playbook.md §1`: WebSearch in parallel (standard mode), primary sources first. Fill `research.md`:
   angle, central question + answer, timeline, people, turns, numbers, myths to test, analogies, accuracy flags and
   **Sources** (one URL per claim; the publish kit copies them).

## Stage 2: Script
1. Read `style-presets.md` (your style) and `script-playbook.md` in full. Choose the structure (§2), compute the word and
   shot budget (§3), and write the narration as plain paragraphs: the cold open (§4), the chapters, the re-hooks, loops
   and callbacks (§5), the ending (§7). Read it aloud in your head; fix anything that stalls.
2. Fill `script.json` per `script-format.md`: `cast` (one locked `look` each; aged variants as separate keys), `sets`,
   `chapters`, then split the narration into `shots` (§8). Every shot gets `visual` (or `image` to reuse a still), a
   `kind`, a `move` and, where it fits, `fx`, `sfx`, `emph`, `lower_third`, `badge`, `board`, `hold`, `text_in_image`.
   Make 25-40 % of shots `kind: clip` with an `animate` prompt, or 80-90 % when `tools.clips_unlimited` is true
   (`visuals-guide.md §The budget reality`). (The user confirmed only Firefly image
   generation is free; video costs credits, so `tools.clips_unlimited` is false.)
3. `python3 doc.py validate <slug>` until `ok: true`; resolve the warnings or have a reason.

### GATE 1: script approval (stop and wait)
Show the user: the title and 2 alternates, the cold open (first ~45 s of narration), the chapter list with times, the
full narration (or a link to a file with it), the style and why, the voice (Sarvam sample path and the rough ₹ cost at ~₹2 per
1,000 chars; or the ElevenLabs characters vs the free month), the counts (shots, unique stills to make, clips wanted), the cast and sets list, and 3
key sources. Ask for approval or edits. After approval: `touch projects/<slug>/APPROVED`.

## Stage 3: Look development (the user makes images; Claude reviews)
1. `python3 prompts.py <slug>` → `images/IMAGE_PROMPTS.md` and `clips/ANIMATE_PROMPTS.md`. Give the user the paths and the
   order: **A** the style anchor, **B** the cast sheets, **C** the set plates (`visuals-guide.md §Making the stills`).
2. When the user drops A-C in, view each image. Check: does it match the style preset, is each character on-model with
   the signature props, no text or watermarks. For boards: `python3 assets.py cutout <slug> <key>` per cutout, and view it.

### GATE 2: look approval (stop and wait)
Approve the style anchor and cast sheets with the user before the 100+ shot stills. Fix any prompt in `script.json`
(`cast.look`, `sets.look`) or in `prompts.py → STYLE_LOCK` and re-run prompts.py.

## Stage 4: Stills (the user)
The user makes section **D** of IMAGE_PROMPTS.md in Firefly, chapter by chapter, keeping the best of `tools.stills_takes`
takes per shot (generations are unlimited, so quality, not quota, is the limit).
On `continue`: `python3 assets.py check <slug>` (renames loose names, crops the Gemini-app watermark only if `tools.wm_crop`, fits to 16:9, sizes
for push-ins, makes `qa/stills_sheet.jpg`). View the sheet; list the shots to regenerate (off-model, wrong subject,
text, extra fingers, a style break) with a fixed prompt for each (`prompts.py <slug> --only S010,S044`). Missing stills
render as labelled placeholders, so drafts are always possible (`--allow-missing`).

## Stage 5: Voice
`python3 voice.py render <slug>` (Sarvam `girish_en_documentary` by default, pace per style; spends prepaid Sarvam credits,
which the user approved for all videos on 2026-12-03. `--provider edge` is the free fallback; `--provider elevenlabs` spends
ElevenLabs credits, so say so first).
Check the printed wpm against the style and the pauses list. If the length misses the target by > 20 %, adjust
`voice.rate` or trim the script (re-validate), then `--force`.

## Stage 6: Clips (the user, optional but the biggest quality lever)
The user works down `clips/ANIMATE_PROMPTS.md` in order in Firefly or the free tools (`visuals-guide.md §Image-to-video`) and saves
`clips/<SHOT>.mp4`. Re-run `assets.py check` to list what arrived. Don't wait idle: Stages 7-8 can run now and be re-run
when more clips land (only the picture re-renders; chunks resume).

## Stage 7: Timeline
`python3 timeline.py <slug>` → `build/timeline.json` + `final/captions.srt`. Read the summary: median shot vs the style,
the longest shot (split anything over 7.5 s in script.json), captions, sfx, music. Then sample frames:
`python3 render.py <slug> --frames <t1,t2,…>` (the cold open, a board, a title card, a captioned close-up, an fx shot)
and look at every one.

## Stage 8: Render
1. Optional draft: `python3 render.py <slug> --preview` (960x540, fast) or a range: `--from 0 --to 60`.
2. Final: `python3 render.py <slug>` (≈ 1.0-1.4× real time on an M4; 60 s chunks that resume if interrupted).
   `--audio-only` re-mixes the sound without re-rendering the picture.

## Stage 9: QA
`python3 qa.py <slug>` must PASS. Then do the visual and listening checks in `audio-and-qa.md §Visual QA`. Fix, re-render
only what's needed, re-run qa.

## Stage 10: Publish kit
`python3 doc.py publish <slug>` → `final/publish.md` (title options, description with chapters and sources, tags).
Finish the title options and description per the style (curiosity title ≤ 60 characters; for "entire history", follow
the "The ENTIRE History of X in N Minutes" pattern without copying another channel's exact title). Thumbnail: the most
dramatic still (or a new one made for it) + 2-4 words, high contrast, one face. Remind the user to tick YouTube's
altered/synthetic content disclosure if it applies. **Never upload.** The user publishes.

### GATE 3: delivery
Show the final paths, the duration, the QA result, the share of shots with real motion, and anything unverified. Ask:
"Anything you'd want done differently next time?"

## Stage 11: Feedback loop
Write `projects/<slug>/retro.md` (what worked, what cost retries and why, lessons). Add reusable lessons to
`references/learnings.md` (its format); promote firm ones into the reference they belong to. Code changes are proposals
for the user, not silent edits. Free disk: delete `build/chunks*`, `build/range.mp4` and previews.

## Hard rules
- No new paid services and no billing-account services (the user's existing Adobe plan is fine). No image or video API
  calls from code; the user makes stills and clips by hand.
- One art style per film. Never mix in stock footage, photos or a different model's look.
- Real people: historical figures freely; living people only as a stylised cartoon, factual and never demeaning; no
  photoreal likeness. No real logos or trademarks drawn (make generic look-alikes). Never another creator's name,
  branding or exact title.
- Every claim traces to `research.md`. Mark legend as legend. No medical, legal or financial advice.
- Sarvam output needs no credit line. Edge output: commercial terms unclear. ElevenLabs free tier: non-commercial with attribution. Tell the user if they
  mention monetising.
- Never print `.env` contents. Never publish or upload.
