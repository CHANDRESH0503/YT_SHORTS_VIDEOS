# Style presets

Pick one per video at `doc.py init --style`. The **style lock** text (the first sentences of every image prompt) is in
`scripts/prompts.py → STYLE_LOCK`. Edit it there, never per shot, so the look stays the same across the film.
The numbers (pace, shot length, captions, voice, grade) are in `config.json → styles`.

## epic-myth: Epic Myth (myths, legends, religious epics, "why didn't X do Y" questions)
- **Look:** 2D anime-feature look (Indian or other mythology): painterly, atmospheric backgrounds; clean line art on
  characters; cel shading with soft gradients; golden-hour, firelit or moonlit rim light; saffron, crimson, gold and
  deep teal. Heroic proportions and detailed jewellery.
- **Cast:** every recurring character gets a sheet (`cast/<key>.png`), plus a green-screen cutout if they appear on
  boards. Their signature props (axe, bow, ten heads) are in their `look` text.
- **Shots:** wide establishing → full figure → close-up on the emotional line. Close-ups of faces on reveals ("was
  human."). The same sets recur (mountain, battlefield, palace, river bank): make set plates and reuse them.
- **Graphics:** a lower third (gold serif name + small-caps role) the first time each character appears; a title card
  after the cold open (~0:40); numbered badges for each "answer" or step; parchment **boards** to explain rules,
  comparisons and logic (pills popping in on their words, cutouts, arrows, an empty dashed slot for "what's missing").
  Aim for 1 board per 45-60 s.
- **Captions:** on, burned in, one line, white with yellow keywords (`emph`). Keep the bottom 20 % of images calm.
- **Sound:** a continuous low music bed (mystery / tension), ducked under the voice; a few sfx on actions (thunder,
  shing, steps, splash); `hold` 0.8-1.5 s after big reveals.
- **Voice:** calm, deep, deliberate (Sarvam `girish_en_documentary` pace 0.82; edge fallback `en-US-AndrewNeural -20%`).

## doodle-biz: Doodle Biography (people, companies, money, "the entire history of …")
- **Look:** a whimsical hand-drawn editorial cartoon: stick-figure people with round white heads, dot eyes and expressive
  brows; thick black ink outlines; cosy, detailed backgrounds; cream, ochre and brown with a royal blue and gold accent.
- **The protagonist** has one signature accessory that makes him recognisable at any age (glasses + a red can,
  a flat cap as a kid). **Age the cast** with separate sheets (`hero_kid`, `hero_young`, `hero_old`).
  For real living people: a stylised cartoon only, never a photoreal likeness, and nothing that mocks them.
- **Text is part of the picture.** Put the joke or number in the image itself (`text_in_image`): signs ("PATIENCE"),
  price tags ("$40"), labels, a hand-drawn chart, a banner. Keep each one to 1-4 words, spelled exactly.
- **Comedy staging:** big reaction close-ups (crying, smug, sweating) on the punchline; split-screen before/after
  panels (ask for "a two-panel split image: left …, right …"); crowds of identical stick people for "everyone".
- **No captions, no music** in the reference. Do use sfx on gags (pop, ding, whoosh, boing-like plops) and short
  stingers on reveals. Optional light music if the user wants it.
- **Voice:** energetic, conversational, slightly smug (Sarvam `girish_en_documentary` pace 1.13; edge fallback `en-US-ChristopherNeural +26%`). Write like you talk.

## ink-chronicle: Ink Chronicle (countries, empires, eras, "the entire history of …")
- **Look:** a detailed ink-line cartoon: simple round-white-head people in historically accurate period clothes and
  armour; rich, gritty backgrounds with cinematic light (dust, smoke, god rays); slate, sand, rust and olive lifted by
  firelight or sunsets. Serious, with a touch of dark humour.
- **Shots:** lots of establishing landscapes (rivers, walls, palaces, battlefields) between character moments; one
  "everyman" per era (a farmer, a soldier, a scribe) who reacts to history; rulers framed on thrones in big halls;
  disasters as wide shots (floods, burning cities). Use `mist`, `smoke`, `dust`, `rain` and `god_rays` fx on stills.
- **No captions, no chapter cards.** Eras flow by narration. Era changes can use `transition: dip` (a short dip to black).
- **Sound:** a low tension bed is optional (the reference has almost none); ambience per set (wind, river, fire) and
  sfx on battles and disasters.
- **Voice:** a deep, confident documentary narrator (Sarvam `girish_en_documentary` pace 1.24; edge fallback `en-US-BrianNeural +4%`), dense but clear.

## Adding a style
Add a block to `config.json → styles` (wpm, median_shot_sec, captions, lower_thirds, boards, music, voice, grade,
caption_style, accent, board_bg) and a `STYLE_LOCK` entry in `prompts.py`. Make a 6-image style test in Firefly (Nano Banana Pro) before
committing to 100+ stills.
