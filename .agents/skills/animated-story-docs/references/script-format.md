# `script.json` format

`doc.py init` writes the skeleton; you fill it at Stage 2. `doc.py validate <slug>` checks it.

```jsonc
{
  "title": "Why Didn't Parashurama Kill Ravana?",
  "idea": "the user's original line",
  "style": "epic-myth",                     // epic-myth | doodle-biz | ink-chronicle (config.json → styles)
  "minutes_target": 9,
  "lang": "en",
  "promise": "We test every popular answer against the texts.",   // also the style-anchor prompt and description lead
  "central_question": "Why did Vishnu need a new birth for a job a living avatar could do?",
  "tags": ["ramayana", "parashurama", "..."],
  "captions": true,                        // optional; default from the style
  "voice": {"provider": "sarvam", "speaker": "girish_en_documentary", "pace": 0.82},   // optional overrides (edge: "voice", "rate")
  "music": {"mood": "mystery"},            // a mood folder in bilingual-3d-shorts/assets/music, or {"file": "music/x.mp3"}; null = none

  "cast": {                                // recurring characters: ONE locked description each
    "parashurama": {
      "name": "Parashurama",
      "look": "tall lean-muscular warrior sage, dark skin, long black matted hair in a top-knot, short beard, three white ash lines on the forehead, leopard-skin dhoti, rudraksha beads, a huge double-bladed silver axe on his shoulder, a golden bow",
      "cutout": true,                      // also make cast/parashurama_cut.png on green for boards
      "cutout_pose": "standing, axe on his shoulder, facing the viewer"
    }
  },
  "sets": {                                // recurring locations: empty plates, reused by several shots
    "mahendra": {"look": "a lone jagged dark mountain at dusk, violet and orange sky, rocky path"}
  },
  "chapters": [
    {"id": "c0", "title": "Two avatars, one Ravana"},
    {"id": "c1", "title": "A boon with a hole in it"}
  ],

  "shots": [
    {
      "id": "S001", "chapter": "c0",
      "say": "When Rama was born in Ayodhya, another avatar of Vishnu was already walking the earth.",
      "kind": "clip",                      // image | clip | board | title
      "visual": "Parashurama strides along a snowy Himalayan ridge above the clouds at sunrise, axe on his shoulder, seen full-body from a low angle",
      "cast": ["parashurama"], "set": null,
      "framing": "wide, low angle",        // optional, goes into the prompt
      "animate": "He walks steadily forward along the ridge, his hair and cloth moving in the wind, clouds drifting below",
      "camera": "slow tracking shot following him",   // optional, for the clip prompt
      "move": "push_in",                   // camera move on the still (also the fallback if the clip is missing)
      "fx": ["mist"],                      // procedural atmosphere on top (config shots.fx)
      "lower_third": {"name": "Parashurama", "sub": "The warrior sage"},
      "emph": ["avatar"],                  // caption words in the accent colour (must be in `say`)
      "sfx": [{"name": "wind", "offset": 0.0}, {"name": "steps", "word": "walking"}],
      "ambience": "wind",                  // starts a looping ambience bed from this shot ("none" stops it)
      "music": "tension",                  // switch the music bed from this shot ("stop", "stinger", a mood)
      "transition": "cut",                 // cut | dissolve | dip (into this shot)
      "hold": 0,                           // seconds of silence at the start of this shot
      "priority": true                     // push this clip up the ANIMATE_PROMPTS order
    },
    {"id": "S002", "chapter": "c0", "say": "The warrior sage with the axe,", "kind": "image",
     "image": "S001", "move": "punch_in", "focus": [0.55, 0.35]},          // reuse S001's still, closer framing
    {"id": "S007", "chapter": "c0", "say": "", "hold": 1.6, "kind": "title",
     "title": {"text": "Why Parashurama never killed Ravana", "label": "The Ramayana", "image": "S006"}},
    {"id": "S012", "chapter": "c1", "kind": "board",
     "say": "Ravana asked to be safe from gods, gandharvas, yakshas and demons.",
     "badge": "1|The boon",
     "board": {"bg": "parchment", "items": [
       {"type": "sprite", "src": "cut:brahma",  "x": 0.16, "y": 0.66, "h": 0.5, "at": 0},
       {"type": "sprite", "src": "cut:ravana",  "x": 0.84, "y": 0.64, "h": 0.55, "at": 0, "anim": "slide_left"},
       {"type": "list", "items": ["GODS", "GANDHARVAS", "YAKSHAS", "DEMONS"],
        "at": ["gods", "gandharvas", "yakshas", "demons"], "x": 0.5, "y": 0.2, "gap": 0.075},
       {"type": "slot", "x": 0.5, "y": 0.6, "w": 0.18, "h": 0.07, "at": "demons"}
     ]}}
  ]
}
```

## Field rules
- `id`: `S001`… in order. The still file is `images/<id>.png` unless `image` points at another shot id, a set key
  (`sets/<key>.png`) or a cast key.
- `say`: this shot's narration, exactly. Shots with `say: ""` need `hold` (a silent beat).
- `kind: clip`: also needs `animate`. When `clips/<id>.mp4` is missing, the still is used with `move` + `fx`, so a
  video always renders.
- `move`: push_in, pull_out, pan_left, pan_right, tilt_up, tilt_down, drift, hold, punch_in. Don't repeat the same move
  twice in a row. `focus` [x, y] (0-1) sets the push target (a face).
- `fx`: embers, dust, rain, snow, mist, smoke, sparkle, flicker (candle and firelight), god_rays, water_shimmer, shake.
  1-2 per shot at most, and they must fit the image (fire → embers + flicker).
- `text_in_image`: ["PATIENCE"]: words the image model should letter into the picture (doodle-biz).
- `badge`: "n|TEXT" or {n, text, sec}: a numbered pill at the top centre.
- `board.items`: sprite (`src` = `cut:<cast key>` cutout or a shot id still; x, y = centre; h = height share; anim
  pop | slide_left | slide_right | fade; flip), pill (text, x, y), list (items, at[], x, y, gap), text (text, x, y,
  size, serif, color), arrow (from [x,y], to [x,y], curve, color, draw_sec), slot (x, y, w, h). `at` = a word of this
  shot's `say` or seconds from the shot start.
- `sfx[].name`: a file stem in the SFX kit (doctor.py lists the folders); `word` places it on that word, `offset` shifts it.
