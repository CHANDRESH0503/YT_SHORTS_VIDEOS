---
name: faceless-shorts
description: Build local code-rendered scenes for Shorts in YT_VIDEOS or produce a standalone faceless vertical video when explicitly requested. Use for realistic motion generated from code, procedural 3D and 2D scenes, paper-cut history, or an existing faceless render.
---

# Faceless Shorts

Read the [workspace workflow](../../../.claude/skills/faceless-shorts/SKILL.md) and the chosen engine’s `STYLE.md` under `.claude/skills/faceless-shorts/styles/` before designing shots. The six available styles are Paper Atlas for history, Inside Out for flat diagrams, Deep Dive 3D for spatial explainers, Night File 3D for mystery, Stick Story for simple scenarios, and Tall Tale 3D for comic stories.

For reference-led illustration, atmospheric grade, character staging, or timed graphics, use [Code Animation Direction](../code-animation-direction/SKILL.md) with the chosen engine.

## Realistic code-rendered shots

Read [Realistic motion from code](../../../.claude/skills/faceless-shorts/references/realistic-motion.md) before blocking a shot that needs convincing weight, character movement or physical contact. Build the visuals from geometry, rigged shapes, shaders or Canvas paths. Anchor motion to the ground, the object being held or the force causing the motion, then evaluate each pose from shot-local time.

The shared guide includes a runnable Deep Dive contact study and recipes for planted feet, ballistics, fixed-step physics and procedural materials. Play the shot at normal speed and step through the contact frames before exporting.

## Use within a channel Short

The [bilingual Shorts skill](../bilingual-3d-shorts/SKILL.md) owns the rest of the pipeline. Produce caption-free, silent motion shots using its `faceless.py` bridge from `.claude/skills/bilingual-3d-shorts/scripts/`. Use narration timing to place major actions, adapt the selected style’s existing scene and capture helpers, and run `faceless.py <slug> --check` before exporting. Use `--only Sxx` for targeted revisions. The bilingual render applies captions, audio, and the channel outro.

## Standalone mode

Use this mode for explicitly requested standalone faceless work. Run the local `setup.sh` and `selftest.sh` only as needed. Use the style example for the shot code and capture entry points. Reuse local Kokoro narration, Whisper word timing, and the provided sound mix workflow. For slow 3D renders, review sampled frames before running a full export. Use the workflow’s documented preview and contact-sheet commands to verify continuity, caption legibility, and audio before final delivery.

Treat Zapier steps in the source as optional and conditional on an available connector and explicit publishing authorization. If unavailable, deliver the verified local media and publish copy.
