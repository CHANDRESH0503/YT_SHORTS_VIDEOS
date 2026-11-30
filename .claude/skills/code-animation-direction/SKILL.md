---
name: code-animation-direction
description: The code-drawn animation style for YT_VIDEOS Shorts - layered Canvas illustration with its own engine, a project art kit, atmospheric grading, expressive character poses, environmental effects (rain, flood water, light) and timed motion graphics, rendered in headless Chrome at $0. Use for every `anim` shot of a bilingual Short (anim.py), when a Short's animated shots need production-level staging, movement or grade, when revising shots that look static, flat or washed out, or when studying a reference video to borrow its techniques. This replaces the removed faceless-shorts styles.
---

# Code Animation Direction

Ported from the Codex skill in `.agents/skills/code-animation-direction/`. Since 2026-11-30 it is the **only** code-drawn
animation style in the pipeline: the faceless-shorts styles were removed. It is the `anim` visual source of
`../bilingual-3d-shorts/SKILL.md` (Stage 3a-2).

- [references/production-guide.md](references/production-guide.md): choosing a direction, blocking, animating, grading, and the
  render and review checklist. Read it in full before designing shots.
- [references/realistic-motion.md](references/realistic-motion.md): weight, contact, planted feet, follow-through, reproducible time.
- [references/reference-teardown.md](references/reference-teardown.md): frame-by-frame teardown of three benchmark Shorts
  (atmospheric mythology, motion graphics, illustrated character story). Read it when picking techniques.
- `engine/`: the Canvas engine (copied into each project by `anim.py`). `src/main.js` boots and draws; `tools/capture.mjs`
  checks, renders frames, sheets and video (with motion blur, `MB=4`); `src/art.js` is the starter art kit; `src/core/kit.js`
  has paper and map helpers; `src/shots.js` is the template.
- `scripts/review_frames.py`: contact sheets of every frame of a reference video, plus `frames.csv`.
- Worked example: `projects/how-raghavendra-swamy-stopped-the-flood-for-his-/anim/` (22 shots, storm to dawn).

Landscape code-drawn documentaries and explainers use [code-animation-long](../code-animation-long/SKILL.md).

## Workflow

1. **Direction.** From the story and the references, decide for every narration beat what the viewer looks at first and
   what changes. Write the shot table (production guide, "Block, animate, and grade"). Build **one representative shot**
   to final quality before expanding to the whole edit, and look at it at phone size.
2. **Engine and art kit.** `python3 anim.py <slug>` (in `../bilingual-3d-shorts/scripts/`) copies `engine/` to
   `projects/<slug>/anim/` and writes the slots. Grow `anim/src/art.js` into this video's kit: its palette, its cast
   (`figure()` options or new character functions), its 3-6 reusable sets, its weather and light. Keep the visual
   language in the project; treat the starter art as a scaffold.
3. **Block, then animate.** Large shapes and story poses first. Then the primary change, then only the secondary motion
   that adds depth (independent layer parallax, selective light, particles, follow-through). Everything is computed from
   shot-local time and stable seeds (`rnd(i)`), so capture can seek and repeat frames. Each shot runs a linear `camera()`
   across its whole length (about 0.3 zoom change) with `layer()` parallax.
4. **Pipeline.** Use [natural bilingual narration](../bilingual-3d-shorts/references/voice-and-captions.md#natural-bilingual-narration)
   before timing the animation. Read both scripts aloud, audition the hook and a tonal turn, and aim for a continuous take
   in each language. Lock the takes and align the word timings. Time actions to each actual voice timeline and keep the key action inside the
   shot's real length (1-4.6 s). `anim.py <slug> --check`, then `caffeinate -dims python3 anim.py <slug> --export --mb 4 --only Sxx`
   one shot per call. The bilingual render adds captions, overlays, audio, grade and the channel end card.
5. **Review.** Preview at normal speed, then step through the frames before, on and after each cut, accent and final hold.
   Compare one revised shot against the reference and the first draft at phone size before exporting the rest. After
   `render.py --preview`, run `polish.py` and fix "nearly static" shots with a larger move or more motion.

## Rules that make it read as production work

- One motivated light source per shot, with falloff; warm focal light against cool surroundings. No repeated full-frame
  bright washes; a wash is a punctuation mark, used at most once or twice per video.
- Depth through 3-5 layers that move at different rates (sky, far ridge, subject plane, foreground occluder, haze).
- Each shot has a readable key silhouette and a protected caption lane (y ≈ 1250-1550 of 1920 stays calm).
- A shot changes something: a pose, a reveal, a light, weather, a count. Hold the result long enough to read.
- Recurring characters keep their proportions, palette and ground line across every angle.
- Continuity of screen direction: a journey keeps its direction (e.g. left → right toward the goal) across cuts.
- Engine limits: never use canvas `ctx.filter` (blur deadlocks the export); fake depth with haze fills and glow.

## Studying a new reference

`python3 .claude/skills/code-animation-direction/scripts/review_frames.py VIDEO OUTPUT_DIR` from the workspace root (OUTPUT_DIR
must not exist yet). Read the numbered sheets left to right, top to bottom, and use `frames.csv` to locate each frame. Use
source-resolution frames for fast details and the original clip for audio. Record the coverage, and keep what is visible apart
from your guess about how it was made. Append the teardown to `references/reference-teardown.md`.
