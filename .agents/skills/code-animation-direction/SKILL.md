---
name: code-animation-direction
description: The code-drawn animation style for YT_VIDEOS Shorts - layered Canvas illustration with its own engine and a project art kit, atmospheric grading, expressive character poses, weather and light, and timed motion graphics. Use for every `anim` shot of a Short, or when reviewing a reference to improve those techniques. Replaces the removed faceless-shorts styles.
---

# Code Animation Direction

Read the [workspace skill](../../../.claude/skills/code-animation-direction/SKILL.md): it owns the Canvas engine
(`.claude/skills/code-animation-direction/engine/`), the production guide, the motion guide and the reference teardown.
Interpret tool names as their Codex equivalents.

1. Choose a direction from the story and the references. Identify what the viewer should look at and what should change at each narration beat. Build one representative shot before expanding to the whole edit.
2. Run `python3 anim.py <slug>` from `.claude/skills/bilingual-3d-shorts/scripts/`. It copies the engine into `projects/<slug>/anim/`. Grow `anim/src/art.js` into the video's own art kit and write `anim/src/shots.js`, one shot per slot.
3. Block the large shapes and story poses first, then the primary change, then secondary motion. Compute everything from shot-local time and stable seeds. Give every shot a linear camera over its whole length (about 0.3 zoom) with parallax layers.
4. Follow the [bilingual Shorts workflow](../bilingual-3d-shorts/SKILL.md) for channel releases. Run `anim.py <slug> --check`, then export with `caffeinate -dims python3 anim.py <slug> --export --mb 4 --only Sxx`, one shot per call. Never use canvas `ctx.filter`, because it deadlocks the export.
5. Inspect the clean preview at normal speed, then step through the cuts, accents and final holds. Run `polish.py` after the preview render and fix shots it flags as static.

For a new reference, run `python3 .claude/skills/code-animation-direction/scripts/review_frames.py VIDEO OUTPUT_DIR` from the workspace root.
