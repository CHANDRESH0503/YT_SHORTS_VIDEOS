# Visual source decision: code-built 3D, code animation, or Nano Banana?

Decide **per shot**, right after beats.json is written and before Gate 1. Record it in beats.json, and show it at Gate 1
so the user knows exactly which frames they will have to make in Nano Banana.

There are three sources:
| source | who makes it | what it is good at |
|---|---|---|
| `code3d` | Claude, custom three.js + @remotion/three scenes | precise geometric/technical subjects: devices, digits, circuits, orbits, waves |
| `anim` | Claude, layered Canvas illustration with the **code-animation-direction** skill (`anim.py`) | stylised **people, stories, legends, places, weather and maps**: illustrated characters with poses and faces, storms, rivers, temples, lamps, light, cut-paper maps and routes, timed graphics |
| `nano` | the user, by hand in Nano Banana (Gemini / Firefly) | anything **photoreal**: realistic people, animals, food, landscapes, real-world textures |

```json
"visual_plan": {"mode": "code3d | nano | anim | hybrid", "reason": "one or two sentences: why this split, and what the effort is"},
"shots": [{"id": "S01", "source": "code3d", "source_reason": "exact 7-seg digits + lighting sequence", ...}]
```

## Score each shot (0-2 per question, max 10)
| # | Question | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | **Buildable from primitives?** (boxes, cylinders, spheres, extrusions, tubes along curves, planes, particles) | organic: faces, hands, animals, food, plants, fabric, terrain | stylised organic or a single simple organic form (an eye, a cell, a planet) | pure geometry: devices, parts, displays, circuits, gears, graphs, molecules, orbits, waves |
| 2 | **Does precision matter?** (exact digits, counts, segment patterns, sequence order, a labelled part) | no | helpful | essential: an AI image would get it wrong |
| 3 | **Does it animate a process?** (states switching, flow, assembly, sequencing, timing) | still mood shot | some motion | the motion IS the explanation |
| 4 | **Reuse?** (same object or rig used in 3+ shots) | single use | 2 shots | 3+ shots: consistency for free |
| 5 | **Effort to look good** | L: complex surfaces, realism hinges on textures (>2h) | M: custom curves/shapes (~20-40 min) | S: assemble helpers + glow (~10-15 min) |

- **Score ≥ 7 → `code3d`.**
- **Score ≤ 4 → `anim` if the shot can be drawn as stylised illustration (people, story moments, places, maps), otherwise `nano`.**
- **5-6:** choose by the beat's neighbours, keeping a beat's shots on one source where possible.
- **Hard rule:** any shot that needs a **realistic (photoreal)** person, face, animal, food or landscape is always `nano`.
  A **stylised** person, place or story moment can be `anim`.

## When to use `anim` (code animation)
Read `../code-animation-direction/SKILL.md` and its production guide before planning. One project art kit per video
(`anim/src/art.js`, grown from the engine's starter) draws every shot in one consistent look, so the video needs:
- one recurring cast (proportions and palette in `cast`), 3-6 reusable sets (a riverbank, a hall, a village, a map page),
- one motivated light per shot and a warm-vs-cool grade, depth from 3-5 parallax layers,
- a change in every shot (a pose, a reveal, a light, weather, a count) plus a readable hold.

Choose `anim` for legends and mythology, history and places, true stories, emotional character beats, weather and nature in a
stylised look, and maps/routes. Keep `nano` when the shot must look photoreal. The engine renders **visuals only**: voice,
captions, overlays, grade, end card and the Tamil version stay in this pipeline.

## Video-level mode
- **`anim`** when ≥ 70% of shots are stylised people, places or story moments (one art kit per video).
- **`code3d`** when ≥ 70% of shots score ≥ 7. Re-imagine the remaining shots abstractly so the whole video keeps one look
  (for example, the "brain" in the 7-segment Short became time-slices merging).
- **`nano`** when ≤ 30% of shots qualify for `code3d` or `anim`. Don't set up a 3D rig or an art kit for one or two shots.
- **`hybrid`** otherwise. Group sources by beat (whole beats in one source) and match the grade (teal/cyan, red/cyan
  accents) in the Nano Banana prompts, the 3D `Stage` and the anim shots (their palette and light), so the cuts don't jar.
  Avoid mixing `anim` with photoreal `nano` people in the same beat: an illustrated figure next to a photoreal face jars.

## Efficiency budget
Code-built 3D is efficient only if the whole 3D set fits in about **90 minutes of build + review** (about 6 min per shot on
average). `anim` shots cost ~5-10 min each once the project art kit exists (the first representative shot takes longest),
and rendering is ~30-75 s per 5 s shot with `--mb 4`. The same 90-minute budget covers both together. Reuse the rigs: one hero object component with props (state, explode, level) should drive several shots.
If the estimate is over budget, move the lowest-scoring code3d shots to `nano`.

## Examples
| Topic | Decision |
|---|---|
| 7-segment display, QR codes, binary, logic gates, how a lock/gear/engine works | **code3d** (precision + process) |
| Solar system scale, sound waves, magnetism field lines, DNA helix (stylised) | **code3d**, or hybrid for a realistic hero shot |
| What happens if you hold your breath / crack your knuckles, how the heart pumps | **anim** (illustrated body cutaways), code3d for a precise diagram |
| An unsolved mystery, a famous disappearance | **anim** (dark illustrated sets, one light) |
| How the Great Fire of London spread, a trade route, a historical event | **anim** (illustrated scenes + map pages) |
| A place's history across eras (a temple hill, a city, a disputed site) | **anim**: one project set of the place (reused in most shots) + a map + document props; no manual stills needed |
| A funny true story, a clever loophole | **anim** |
| A devotional legend (a saint, a miracle, a temple story) | **anim**: see projects/how-raghavendra-swamy-stopped-the-flood-for-his- (22/22 shots) |
| Crows counting, forensic fingerprints, food, wildlife, real landscapes | **nano** (photoreal), with code3d only for a diagram or counting insert |
| How noise-cancelling headphones work | **hybrid**: a person wearing them (nano) + wave cancellation (code3d) |
