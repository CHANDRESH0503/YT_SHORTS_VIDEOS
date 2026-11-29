# Visuals: shot design, stills, image-to-video

## The budget reality
Stills are not a constraint: the user's Adobe plan gives unlimited Nano Banana Pro in Firefly. Motion is the constraint.
The references animate nearly every shot with image-to-video. If the user's Firefly plan shows partner video models
(Veo 3.1 Fast, Kling) at no credit cost (Adobe has run time-limited unlimited offers on them; the user checks the model
picker), set `tools.clips_unlimited: true` and make 80-90 % of shots clips, like the references. Otherwise free tiers
give roughly 5-15 clips a day across tools, so plan the motion budget honestly:
- **Clips (real motion):** 25-40 % of shots. Spend them on the cold open, every action ("storms off", "cuts off all
  thousand arms", "the flood swept"), chapter openers and the climax. Spread generation over several days.
- **Living stills (everything else):** the renderer moves the camera (`move`) and adds matched atmosphere (`fx`: embers
  near fire, dust in deserts, mist on mountains, rain, god rays in halls, water shimmer). It reads well for establishing
  shots, faces listening, objects and maps, which is what those shots are in the references too.
- **Boards** (epic-myth) are code-animated and cost nothing.
- Never fill the gap with a different look (stock footage, photos): one art style for the whole film.
- Local video models (Wan, LTX) are not an option on this Mac today: they need 10-20 GB of disk for the weights and
  are very slow on 16 GB RAM.

## Shot design (Stage 2b)
- A new picture every 3-4 s (`config.json → styles.*.median_shot_sec`). `doc.py validate` warns past 7.5 s on one shot.
- Mix the shot sizes inside every 4-6 shots: wide (where/when) → medium (who/what) → close-up (feeling or reveal).
- **Reuse stills deliberately:** `image: "S012"` with a different `move`/`focus` gives a second angle for free (push to
  a face, pan to the other character). Set plates (`sets/<key>.png`) serve as empty establishing shots and as backdrops
  that several shots share. Aim for unique stills ≈ 65-75 % of shots.
- Visual metaphors beat literal shots for abstract lines: "wins do not stack" → a rock-paper-scissors board; "the market
  is a moody partner" → a cartoon partner shouting prices; "float" → a funnel of coins.
- The `visual` field is a complete picture description: subject + action (mid-movement for clips) + setting + time
  of day and light + framing. Don't put the style in it (the style lock adds it) or text (unless `text_in_image`).
- No more than 4 plain stills in a row (`max_still_streak`): break a streak with a clip, a board or fx.

## Making the stills in Adobe Firefly with Nano Banana Pro (the user does this; unlimited on their plan)
Never call an image API from code. `prompts.py` writes `images/IMAGE_PROMPTS.md`; the user generates and drops in files.
firefly.adobe.com → Generate image → model Nano Banana Pro → 16:9, 2K; add the listed reference images to each prompt.
Keep one **Firefly Board** per project with the style anchor, cast sheets and plates pinned. (`tools.stills: gemini`
switches the sheet's instructions back to the free Gemini app.)
1. **Style anchor first** (`sets/_style.png`). If it's not right, nothing else will be. Iterate on it with the user.
2. **Cast sheets** (`cast/<key>.png`): turnaround + face close-up on grey. Approve them at Gate 2 before any shot.
3. **Set plates** (`sets/<key>.png`): empty environments.
4. **Shot stills**: each generation gets the style anchor + the cast sheets + the plate the prompt names as references.
   Make `tools.stills_takes` (3) takes and keep the most on-model one; more for the cold open and close-ups.
5. Firefly exports carry no visible watermark, so nothing is cropped. Gemini-app frames have a sparkle bottom-right:
   with `tools.stills: gemini` set `tools.wm_crop: true` (or pass `--wm-crop`) and `assets.py check` crops it.
6. 100-200 stills is a few focused sessions; there is no daily cap on the Adobe plan. Filenames can be loose (`s12.png`,
   `S012 (1).jpg`): `assets.py check` renames them.
7. Cutouts for boards: `cast/<key>_cut.png` on flat #00B140 green, then `assets.py cutout <slug> <key>`.

## Image-to-video (the user does this, free)
`prompts.py` writes `clips/ANIMATE_PROMPTS.md` in priority order (cold open, chapter openers, `priority: true`, the rest).
| Tool | Allowance (check: these change monthly) | Notes |
|---|---|---|
| Adobe Firefly → Generate video (Veo 3.1 Fast, Kling, Runway, Luma, Firefly Video) | costs credits on the user's plan (only images are free) | spend any credits on the cold open and the climax |
| Google Flow (Veo) | ~50 credits/day (≈5 clips) at labs.google/flow; the free plan lets US users turn off the visible watermark | best physics and style keeping; first choice for hero shots |
| Hailuo (MiniMax) | daily free credits | strong on character motion; check for a watermark |
| Kling | free login credits (amount varies) | strong consistency; free exports may be watermarked or queued |
| Meta AI, Vidu, PixVerse, Krea | small daily allowances | backups |
Rules: start frame = the exact still; 16:9; 5 s (10 s when the shot is > 5.5 s); one simple action; camera locked or one
slow move; prompt ends with "keep the exact art style … no morphing, no new characters, no text, no scene cut" (prompts.py
adds this). Reject clips with morphing faces, extra limbs, flicker or watermarks. **A clean still beats a bad clip.**
The renderer fits clips automatically: it slows a short clip down to 0.75×, then holds its last frame with a gentle push,
and trims a long one; any resolution or aspect is centre-cropped to 16:9.

## On-screen graphics (epic-myth)
- Lower third on a character's first appearance (`lower_third`): name + role, 3.4 s, top-left.
- Title card after the cold open (`kind: title`, background = a strong still, blurred).
- Numbered badge per answer or step (`badge: "2|He had retired"`).
- Boards for logic: lists of pills on their words, cutouts facing each other, arrows for "beats" or "passes to",
  an empty dashed slot for "the missing one". 1 per 45-60 s, each 4-8 s.
