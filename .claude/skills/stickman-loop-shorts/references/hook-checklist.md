# Hook checklist (the first 3 s): every item must PASS

This is the user's checklist, drawn from the channel's top-performing shorts. Run it three times: on the script (step 2,
in the table you show for approval), on the built frames (QA, step 6) and on the cover/title (step 8). In each report,
mark every item PASS / FAIL with one line of evidence (the frame time or the words). Don't show a draft or render
while any item FAILS: fix it first. If an item can't pass for this topic, say so and ask the user.

Frames to render for the check: `0.0, 0.5, 1.0, 1.5, 2.0, 3.0` (`capture.mjs frames review/hook "0,0.5,1,1.5,2,3"`),
plus frame 0 alone at full size to judge it as a still.

## Scene: what happens
- [ ] **Something is already moving in frame 1.** No walk-on, wave, logo or title card first.
- [ ] **The action has stakes:** danger, a crash, an escape, disgust, a sudden stop or a burst.
- [ ] **The payoff lands by 1.5 s** (the cage breaks, the airbag pops, the train stops, the packet bursts).
- [ ] **Small cause, big effect, or an idea that seems impossible** (one chain vs a train, a cycle with wings).
- [ ] **Frame 1 is not a calm, everyday scene** (an AC switching on, someone holding an object).

## Camera
- [ ] **Tight on the main object or action**, not a static wide shot of everything.
- [ ] **Cross-section / x-ray view when the topic is "what's inside"** (airbag, train brake, milk packet).
- [ ] **The camera moves or cuts at least once in the first 3 s** (push-in, shake on impact, cut to a close-up).

## Stickman
- [ ] **He is doing the action or is in danger** (drives, rides, drinks, pulls), not watching from the side.
- [ ] **A strong, clear reaction:** scared, shocked, disgusted, hit. Not "happy" or neutral
      (host moods: `scared`, `wow`, `sad`, `dizzy` + `sweat`, knock-back `jump`/`rot`; never `happy`/`laugh` in the hook).
- [ ] **The reaction matches the stakes:** fear for danger, disgust for dirty water, shock for a crash.

## Narration: first line
- [ ] **The first words describe what is on screen right now** ("இந்த தண்ணி…", "ஒரு chain…").
- [ ] **No warm-up lead-in:** never "நம்ம எல்லாரும்…", "உங்களுக்கு தெரியுமா?", "இன்னிக்கு நாம பாக்க போறோம்…".
- [ ] **One line, about 12 words or fewer, said within 2 s** (`capture.mjs check`: line 0 ends ≤ ~2.2 s at speed 1.2).
- [ ] **A question must be concrete and answerable** ("can a cycle with wings fly?"), never a general "how does it work?".
- [ ] **A statement must be surprising on its own** ("one chain stops a whole train").
- [ ] **Never open by saying the topic's premise is false.** Show the surprising truth instead.
- [ ] (Allowed) a full mini-story when it raises the stakes (tiger: escaped, near the city, how to catch it).

## Voice and sound
- [ ] **Voice clear and confident**; don't over-act (tone doesn't decide the hook).
- [ ] **One sharp sound effect on the action:** a bang, brake screech, roar or splash (`boom`, `screech`, `roar`,
      `splash`, `smallboom`, `clank` in sfx.py), loud enough to cut through the voice.
- [ ] **No silence before the first word** (`lead` ≤ 0.15 s; a user voice file is trimmed by use_voice.py, check it).

## On-screen text
- [ ] **The first line appears as a big burned-in caption from frame 1**, even in Tamil videos (this is the ONE
      exception to "no subtitles in Tamil": only the hook line, only in the first ~2 s).
- [ ] **The one key word is highlighted** (yellow, bigger): புலி, balloon, chain, தண்ணி, பாக்கெட்.
      English words in English letters, as everywhere else.

## Title and thumbnail frame
- [ ] **The title promises the same thing the first scene shows.**
- [ ] **Frame 1 works as a still:** with the sound off, a viewer can tell what is happening.

## How the milk example scores (don't copy its hook blindly)
The milk template's hook FAILS several items: the host is laughing (not scared/shocked), the scene is a calm working
machine (no stakes, no payoff by 1.5 s), there is no burned-in first-line caption, and the line runs to 3.3 s.
A passing version: frame 0 tight on a packet bursting under the sealing jaws, milk splashing on a shocked host, SPLASH
sound at ~1.0 s, a camera shake + push-in, caption "தினமும் 60 லட்சம் **பாக்கெட்**!" from frame 0.

## Hook caption (code)
Draw it in `ui()` from t = 0 until line 0 ends (+0.2 s fade). Keep it inside y 250-650 (clear of the Shorts UI and
off the action), split into at most 2 lines, `font(96-120, 900)`, white fill with a ~18 px ink stroke, the key word in
`#FFD23F` and ~1.15x size, a pop-in scale at t = 0 that starts already visible (frame 0 must show it). Put the key word
in script.json as `"hookKey": "பாக்கெட்"` on line 0 so it's reviewed with the script.
