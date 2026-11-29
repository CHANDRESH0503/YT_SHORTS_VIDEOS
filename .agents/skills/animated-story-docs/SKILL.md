---
name: animated-story-docs
description: Produce or continue a long-form illustrated 16:9 YouTube documentary in YT_VIDEOS. Use for animated historical, mythology, biography, or narrative documentaries. Route vertical Shorts to bilingual-3d-shorts.
---

# Animated Story Documentaries

Reuse the [animated documentary playbook](../../../.claude/skills/animated-story-docs/SKILL.md) and its scripts and assets in `.claude/skills/animated-story-docs/`. Typical output is a narrated 16:9 documentary with an MP4, SRT, and publish copy.

1. Inspect the project first. From the skill’s `scripts/` folder run `python3 doc.py status <slug>` for a recognized project. For new work use `doctor.py` and `doc.py init` with the requested length and a fitting visual preset. Read [style presets](../../../.claude/skills/animated-story-docs/references/style-presets.md) and the [script playbook](../../../.claude/skills/animated-story-docs/references/script-playbook.md) before scripting.
2. Keep claim-to-source notes in `research.md`. Write and validate the narration, shot list, recurring figures, and locations in `script.json`. Keep one visual language through the documentary and identify disputed or reconstructed material on screen as needed.
3. Use `prompts.py` to keep the artwork and motion prompts consistent. Read the [visuals guide](../../../.claude/skills/animated-story-docs/references/visuals-guide.md) for the asset naming and drop-in workflow. Use permitted generation tools or existing assets where available. Supply prompts for any scenes that genuinely depend on user-supplied assets and continue the scenes and audio you can finish independently.
4. Reuse `voice.py`, `timeline.py`, and `render.py`. Time cuts to the narration and reserve the animation budget for moments whose meaning depends on motion. Preserve the no-new-spend workflow. A draft may contain placeholders, but the final picture must use verified assets.
5. Run `qa.py` and use [audio and QA](../../../.claude/skills/animated-story-docs/references/audio-and-qa.md) to review actual renders and audio. Resolve blocking visual defects, caption lag, missing media, and technical failures. Run `doc.py publish <slug>` and deliver the finished MP4, captions, and publish copy.
