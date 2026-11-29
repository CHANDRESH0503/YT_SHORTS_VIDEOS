---
name: code-animation-direction
description: Direct reference-led, code-rendered vertical animation in YT_VIDEOS. Use when a Short needs layered illustration, atmospheric grading, expressive character poses, or timed motion graphics, or when reviewing a reference to improve those techniques.
---

# Code Animation Direction

Use this skill during visual development or when revising a code-rendered Short whose staging, movement, or grade needs work. Read the [production guide](references/production-guide.md) for shot design, implementation, and review. Read the [three-video teardown](references/reference-teardown.md) when selecting techniques from the workspace benchmarks.

1. Choose a direction from the story and the references. Identify what the viewer should look at and what should change at each narration beat. Build one representative shot before expanding to the whole edit.
2. Reuse the [faceless Shorts engines](../faceless-shorts/SKILL.md). Start with Canvas for illustration or graphic layouts. Use an existing Three.js style when orientation, lighting, or contact needs scene geometry. Keep the visual language in the project's scene code and treat the engine example as a scaffold.
3. Block the large shapes and story poses first. Add independent layer motion, selective lighting, or a graphic transition when motivated by the shot. Compute pose, camera, and procedural detail from shot-local time so capture can seek and repeat frames. Use the existing realistic-motion guide for contact, weight, and foot plants.
4. Follow the [bilingual Shorts workflow](../bilingual-3d-shorts/SKILL.md) for channel releases. Use its existing faceless shot source and bridge. Review English and Tamil framing and action timing against the actual timelines. For standalone work, follow the faceless Shorts delivery route.
5. Inspect the clean preview at normal speed, then step through the cuts, accents, and final holds. Compare a representative revised shot with the reference and the initial draft at phone size before exporting the rest.

For a new reference, run `python3 .agents/skills/code-animation-direction/scripts/review_frames.py VIDEO OUTPUT_DIR` from the workspace root. Read the numbered sheets left to right and top to bottom, using `frames.csv` to locate each frame. Use source-resolution sequences for fast details and the original clip for audio. Record the coverage and distinguish visible behavior from your implementation hypothesis.
