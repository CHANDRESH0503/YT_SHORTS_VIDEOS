# Realistic motion from code

Build the visuals from geometry, rigged shapes, Canvas paths, procedural shaders or code-painted surfaces. Keep scene inputs free of image, sprite, video and HDRI files. Rendered frames and contact sheets are outputs. For a bilingual shot, use `source: "anim"` and the `anim.py` bridge (Canvas engine in `../engine/`). Use the shot's local seconds for motion and place the visible contact or reveal on the narration beat.

## Choose how the motion is driven

| What the viewer needs to see | Technique |
|---|---|
| A deliberate gesture, lift, or mechanism | Block the rest pose, preparation, contact, release and recovery. Space the poses according to mass and effort. Use joint pivots and a curved path where the anatomy or mechanism calls for it. A rigid object keeps its shape. |
| A planted foot or a hand on a handle | Express the contact point in the surface's coordinate space. During contact, hold the point fixed on that surface and solve the limb toward it with two-bone IK or a rig constraint. Move the pelvis over the supporting foot and counter-rotate the shoulders. Give the swing foot a clearance arc and blend into heel strike and toe-off. |
| A drop, bounce, roll, or pendulum | Use an analytic trajectory when the trajectory and contacts are known. Align the impact to the visible surface, reduce rebound speed at each hit, and derive rolling angle from distance divided by radius. Use an authored release or contact time to align the event to narration. |
| Several colliders or a stack that topples | Use a fixed-step solver, such as Rapier, when interactions determine the outcome. Precompute the transforms sequentially from a fixed seed and initial state, then sample them by time during capture. Enable continuous collision detection when a fast body can cross a thin collider in one step. |
| A strap, loose cloth, or a branch | Drive the attachment from its parent, then delay and damp the response down the chain with `follow` or a spring. For collisions or pinned cloth, bake the simulation first. |
| A flat diagram or paper-cut figure | Animate hinges and anchor points. Keep a prop in the same scene coordinates as the hand while held. Give separated depths different amounts of parallax. Use contact shadows and distinct material spacing so the layers read at phone size. |

Derived from [Lasseter's SIGGRAPH paper on timing, arcs and overlapping action](https://users.cs.northwestern.edu/~animation/Lasseter_1987.pdf), [Three.js CCD IK](https://threejs.org/docs/pages/CCDIKSolver.html), [Glenn Fiedler's fixed-timestep article](https://gafferongames.com/post/fix_your_timestep/), and [Rapier rigid bodies](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/) and [determinism](https://rapier.rs/docs/user_guides/javascript/determinism/) documentation.

### Ground a character

- Mark the plant, lift and landing times for each foot. Sample the root path at the landing time to place the world-space plant target. For every stance frame, convert that same target into the hip's local space. Use a knee pole to keep the bend pointed forward. Clamp to the leg's reach and adjust the hip path when clamping would make the planted foot drift. Give a close-up rig a separate ankle or foot pivot for sole alignment.
- For a stylized wide shot driven by a phase cycle, derive phase from distance traveled rather than elapsed time alone. Set the distance per cycle from the rig's measured stride and fade into separate start and stop poses. Use explicit plant targets when a close-up exposes foot sliding. Apply the same principle to a hand on a moving handle by storing the target in handle-local space.
- Start a heavy lift with a weight shift and a grip. Move the world-space prop from its support to the hand on the contact frame, preserving its pose during the handoff. Add small, delayed changes at the wrist, shoulders and loose clothing as the load settles. Generic overshoot is useful for elastic motion and can make a braced hand or rigid joint look weightless.

For the contact constraint and blending around stance, see [Kovar, Schreiner and Gleicher's footskate paper](https://graphics.cs.wisc.edu/Papers/2002/KSG02/).

### Make the shot reproducible

- Compute each pose, camera and effect from the requested sample time. Use shot-local time for action and film time for cues. In Remotion, derive time from `useCurrentFrame() / fps`. Initialize geometry and material variation with a stable seed, and sample continuous noise for wind or handheld drift. Frame-dependent random values produce flicker.
- Assign the whole relevant pose on each draw. Capture can seek backward, repeat a frame, or request shutter subframes fractional seconds apart. For a baked simulation, interpolate translation and slerp rotation between recorded samples. Interpolate continuous transforms within a shot and hard-switch at cuts.
- Canvas (the anim engine) suits planar, illustrated action; scenes that truly need geometry, PBR materials and shadows belong to the pipeline's `code3d` source (three.js). Rapier or Blender Python can help on shots that need many contacts or an advanced rig. Budget their simulation, bake and render time first. Their geometry and materials can also be made entirely from code.

See [Remotion's frame clock](https://www.remotion.dev/docs/use-current-frame) and [seeded random helper](https://www.remotion.dev/docs/random), [Three.js PMREM generation](https://threejs.org/docs/pages/PMREMGenerator.html), and [Blender's Python keyframe API](https://docs.blender.org/api/current/bpy.types.bpy_struct.html?highlight=path_resolve#bpy.types.bpy_struct.keyframe_insert).

### Light and review the movement

1. Give the main object a clear silhouette and build depth with a motivated key, a shadow receiver, a foreground or background reference and roughness variation. In Canvas, fake form with gradients and a rim glow; in three.js start with `MeshStandardMaterial`. Use geometry bevels, vertex colors, noise, bump or code-painted details at believable scale. A small inlay on a round prop makes its rotation visible.
2. Block with a locked camera. Add a gradual dolly or orbit where it clarifies space. For depth of field, focus on the active subject's camera-space depth and check that its point of contact stays legible. Increase shutter sampling only after the timing works. Keep critical captions sharp in the final compositing pass.
3. Capture the frames immediately before, on and after the contact. Play the shot at normal speed and step through it to spot sliding, clipping, abrupt curve changes and distracting camera motion. Seek out of order and compare the same time again for state leaks. Review the final vertical frame for readability. The soft shadow, key pose and timing do more to communicate weight than strong blur or bloom.

See [Three.js standard materials](https://threejs.org/docs/pages/MeshStandardMaterial.html) for roughness, metalness and environment lighting.
