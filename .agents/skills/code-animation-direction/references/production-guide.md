# Production guide

## Choose a direction

| The story needs | Start with | Spend the detail on |
| --- | --- | --- |
| Atmosphere, scale, or a ceremonial reveal | Canvas with layered silhouettes, radial light and occlusion | A strong key silhouette, depth through overlap and contrast, one motivated source of light |
| Steps, quantities, or comparisons | Canvas geometry for scene-integrated graphs, or the existing localized Remotion infographic overlay for editorial graphics | Layout that survives longer translated text, stable numeral alignment, clean arrival and reading holds |
| A character noticing or doing something | Canvas with torso, head, arms, and props attached at named pivots | The staging of the reaction, a readable key pose, consistent prop and hand positions |
| An explanation that depends on an orbit, changing perspective, or physical contact | An existing Three.js engine | Geometry and contact first, then shot-specific lighting and motion |

Paper Atlas provides a Canvas capture scaffold, layering primitives, and environment examples. Inside Out offers simple pose and prop patterns. Their example art has its own palette, camera behavior, and cut choices. Own those choices inside the new project. In particular, inspect the starter's automatic punch, flash, and end fade before adding new effects. Deep Dive and Night File provide spatial scaffolds with their own look controls.

## Block, animate, and grade

- For each shot, write down the shot ID, image to read first, narration cue, event time, reveal or pose, and the image to hold at the end. Use the voice timings for each cut. When reusing a clip across languages, inspect where the localized timeline trims and retimes it. If the same event cannot align cleanly in both, use the existing pipeline's targeted revision workflow or stage a readable hold around the cue.
- Make a portrait style frame with a readable silhouette and a protected caption lane. Set shadow, middle, and highlight colors before adding texture. Use one consistent material treatment across subjects and sets. At bright and dark extremes, check the graded frame on a small screen.
- Animate the primary change first. Use a cut or a sharp pose change when it improves comprehension, then add only the secondary motion needed for depth or follow-through. Include a settle or hold long enough to see the result. Reset Canvas transforms and blend state with balanced saves and restores. Derive movement, particles, and timing from the requested time and stable seeds.
- Keep framing and camera moves purposeful. Move foreground, subject and distant planes at different amplitudes when the shot calls for parallax. Build with overscan where the engine pans or scales. Keep editorial counters and titles still while their contents change. Use a hard or matched cut for clarity, a mask reveal for a shared shape or direction, or a short dissolve for an intentional transformation. Avoid repeated bright washes that interrupt readability.

## Recipes from the references

**Atmospheric reveal.** Compose a background wash, distant silhouettes, a focused light behind the subject, and sparse foreground haze or occlusion. Animate the light or the mask to reveal a stronger key pose. Tie any light or haze movement to the object or camera that motivates it. Give the brightest area a falloff so the figure and caption are still readable. The cosmic-to-character reveal in reference 2 shows how a warm light can connect a scale change.

**Motion graphic.** Hold title, units, and labels in fixed regions. Use one clamped progress value for the changing figure and its matching indicator. Use accurate relative lengths on quantitative graphics and a simple progression marker when the data does not support a proportional chart. Stagger independent rows on spoken item names. End at the exact value and leave a reading hold. Use the Remotion overlay route for language-specific text, and keep intentional in-world lettering localized where the story requires it.

**Character beat.** Establish a neutral pose and a reaction or action pose. Move gaze or weight just before the main action. Place the prop in the hand's coordinate space through the hold and keep the planted foot or seated base anchored. Let an accessory or loose material settle after the main pose. Reuse the same character proportions and ground line across angle changes. The stable silhouette in reference 4 lets the exposed surface change while the subject remains recognizable.

## Render and review

In bilingual projects use the existing `source: "faceless"` shot source and a supported `visual_plan.faceless_style`. Scaffold via `faceless.py <slug>`, then use its project-local `src/shots.js` and generated `slots.json`. The bridge exports five-second, 30 fps visual clips from the slot start and midpoint PNGs. Keep the intended action and hold inside the usable part of each slot. Do a targeted `--check` and `--export --only Sxx` before rendering the batch. Use the final Remotion comp to check captions, audio and branding.

- Inspect silhouette and reading order at a phone scale. Check the English and Tamil captions on the most crowded frame, with the final grade applied.
- Inspect one frame before, on, and after each cut or contact. Step through entrances and exits for clipping, frozen gaps, unintended flashes, and duplicate camera effects. Compare the same source frame after seeking forward and backward for state leaks.
- Check that graphic endpoints match the narration and hold cleanly. Look at the final trim in each language. Preview at normal speed for timing, then revisit individual frames to diagnose any issue.
- Treat the visual comparison as shot-specific. A reference sped up or slowed down for review can expose motion details. Normal playback establishes whether the image reads at the intended pace.

Implementation references. [Remotion frame timing](https://www.remotion.dev/docs/use-current-frame), [Remotion interpolation](https://www.remotion.dev/docs/interpolate), [Canvas compositing](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation), [FFmpeg contact sheets and scene detection](https://ffmpeg.org/ffmpeg-filters.html).
