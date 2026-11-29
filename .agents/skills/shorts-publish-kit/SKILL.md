---
name: shorts-publish-kit
description: Generate branded thumbnails, titles, descriptions, tags, and hashtags for finished bilingual YouTube Shorts in YT_VIDEOS. Use after video QA or for a publishing-kit or thumbnail request for an existing Short.
---

# Shorts Publish Kit

Use the existing [publish-kit workflow](../../../.claude/skills/shorts-publish-kit/SKILL.md), [SEO playbook](../../../.claude/skills/shorts-publish-kit/references/seo-playbook.md), and [channel configuration](../../../.claude/skills/shorts-publish-kit/config.json). The kit owns channel naming, subscribe copy, cross-channel promotion, and provider-specific voice attribution.

From the workspace root, run the existing script with `python3 .claude/skills/shorts-publish-kit/scripts/publish_kit.py <command> <slug>`.

1. For a final release kit, verify both MP4s passed video QA, including their localized channel end cards. For a thumbnail-only or copy-only request, run the applicable subset.
2. Use `frames` for a standard project to compare candidates. For a custom project, choose and inspect a clean hero keyframe and provide it under the expected `keyframes/` name. Author `publish.json` using the script’s schema and sourced video claims. Check that the 2–4 word thumbnail hook reads at phone size and that the Tamil copy sounds natural.
3. Run `all` to validate copy, render the real Remotion thumbnails, and generate `publish_en.md` and `publish_ta.md`. Use `validate`, `thumbs`, or `finalize` independently for targeted revisions. Keep `audio/<lang>/words.json` provider metadata accurate so descriptions credit the actual voice provider.
4. Inspect the English **How is this** and Tamil **How is this - Tamil** badges and glyphs on both vertical and landscape thumbnails. Confirm the generated copy points to the actual video and SRT filenames. A caption track must correspond to that edition’s timing.
5. Deliver both `thumbnail_<lang>.jpg` and `thumbnail_<lang>_16x9.jpg` plus the two upload copy files. Publishing to the channel is a separate action that requires authorization.
