# Teardown of the three reference videos (watched in full, 2026-11-28)

All three are faceless, AI-illustrated, narrated long-form videos (16:9). Each was transcribed in full (faster-whisper),
cut-detected (`select='gt(scene,0.3)'`), sampled one frame every 6 s, filmstripped at 2.5 fps on 9 sample shots, and
loudness-measured (EBU R128). Use these numbers as targets. The style presets in `config.json` come from here.

| | Epic Myth | Doodle Biography | Ink Chronicle |
|---|---|---|---|
| Reference | Thrones And Riddles, "Why Didn't Parashurama Kill Ravana? (He Could Have)" | CEOzoned, "The ENTIRE History of Warren Buffett in 13 Minutes" | Genius History, "The ENTIRE History of China in 20 Minutes" |
| Length | 9:03 | 13:30 | 20:12 |
| Views at research time | 282k in 4 days | 493k in 3 weeks | 678k in 7 weeks |
| Narration pace | ~136 wpm, unhurried, pauses after reveals | ~185 wpm, fast, comic timing | ~205 wpm, dense documentary |
| Shots (cuts) | 114 · median 3.65 s · mean 4.7 s | 243 · median 3.1 s · mean 3.3 s | 318 · median 3.5 s · mean 3.8 s |
| Captions | yes, one line, white ExtraBold sans with yellow keywords, bottom-centre over a soft dark band | none | none |
| Music | continuous low bed (no gaps > 0.4 s at -45 dB) | none (206 silent gaps) | none or nearly none (223 gaps) |
| Loudness | -15.2 LUFS, LRA 3.1 | -23.7 LUFS (too quiet: don't copy) | -20.1 LUFS |
| On-screen graphics | serif name cards (top-left), a serif title card at 0:42, numbered answer badges, parchment "boards" with pills, arrows, cutouts and empty dashed slots | text drawn *inside* the illustrations (signs, labels, charts, "PATIENCE", "$40"), split-screen before/after panels, a drawn subscribe card | none: pure illustration |
| Motion | real image-to-video on most shots: walking, arms, water, dust, fire; camera mostly locked or a slow push | real image-to-video: gestures, walking, crowds, reactions; occasional zoom-punch transitions | real image-to-video: walking, wind, smoke, floods; slow pans on establishing shots |

## How they are made (inferred from the frames, and matching 2026 creator workflows)
1. **Stills first.** Every shot starts as an AI image from a consistent model (Nano Banana / Nano Banana Pro is the usual
   choice in 2026: it keeps characters consistent from uploaded reference sheets and can draw legible text). Signs of it:
   the same characters (face, costume, props) and the same sets recur shot after shot, text inside the Buffett frames is
   clean, and some sets are clearly **reused plates**. The Parashurama river bank appears empty, then with Ravana, then
   with the linga, all from the same camera.
2. **Then image-to-video.** Most shots move in ways a camera move can't fake (a character walks across the frame, a
   thousand arms hold back a river, water rises). The motion is short (one action per 3-5 s shot), with the camera
   mostly locked off. That is the signature of start-frame image-to-video (Kling, Veo/Flow, Hailuo, Seedance).
3. **One voice, one take.** A TTS narrator (likely ElevenLabs) reads the whole script; the edit is cut to the voice.
4. **The edit is simple.** Hard cuts on sentence or clause boundaries, a new picture every ~3.5 s, almost no transitions
   (a dissolve into the title card, a few whip/zoom punches in the Buffett video). Graphics only in Epic Myth.

## Writing patterns (from the transcripts)
**Epic Myth: "the question investigation"** (9 min, 8 chapters in the description)
- Cold open (0:00-0:42): the paradox in 4 sentences ("Parashurama was human. So why did Vishnu need a whole new birth for
  a job a living avatar could have done?"), then the promise ("we test every popular answer against the texts. What
  survives says something surprising"). Title card at 0:42.
- Body: set up the rule (the boon), tell the story that makes it an "itch", then **test the popular answers one by one**:
  "Answer one: … There is something to it … But we could not find a single verse … So this one stays a theory."
  Each answer gets a verdict line ("Retired, yes. Unable, no.").
- Analogies at the hard steps: rock-paper-scissors ("wins do not stack like numbers"), a relay race baton.
- Ending: restate all the rejected answers in one breath, give the real answer, a reflective line
  ("Being able to do something and being the one meant to do it are two different things"), and a comment prompt that
  asks for sources. The description has chapters, per-claim sources and "notes on the texts". That is what earns trust.

**Doodle Biography: "the entire history of <person>"** (13.5 min)
- Cold open: three absurd, specific contrasts ("eats breakfast at McDonald's for under 4 bucks … same house he bought
  in 1958 … 5 cans of Coke a day"), a twist ("Nope."), the stakes in numbers, then "So today, we're going through the
  entire history of …. Let's get into it." (0:34)
- Chronological, with a punchline every 10-20 s: short asides ("Meanwhile, I was eating crayons at six. No judgment."),
  one-word beats ("Ouch." "Petty? Yes. Legendary? Also, yes."), and running callbacks ("Patience. Remember that word.",
  "Remember 6-year-old Warren selling Coke bottles? Full circle.").
- Every number is made concrete and every lesson is said plainly ("Don't sell a good thing too early.").
- A subscribe ask at ~40 % ("before we continue, if you're enjoying this story so far …"), then a "So what is the real
  secret?" recap of 5 rules, an image from the start (snowball), a 3-word mantra, and "which company next?" in the comments.

**Ink Chronicle: "the entire history of <civilisation>"** (20 min)
- Cold open: a superlative claim with contrasts ("China has died more times than any country on Earth. Rome fell
  once …"), the central question ("So how has China refused to stay dead for over 4,000 years?"), then straight into the
  first era (0:36). There are no chapter cards: eras flow into each other through "but", "then" and "eventually".
- One recurring explanatory idea that organises everything (the Mandate of Heaven cycle), stated early and re-used
  at each fall.
- Each era is told as a mini-story: a person with a vivid detail (fingernails fell off; walked past his door three
  times), the turn, the cost in numbers, and the "most incredible detail" beat.
- Ending: "When you look at modern China, you are not just looking at …", three callbacks to early images (turtle-shell
  characters, the Yellow River), a closing metaphor, then a short like/subscribe.

## What to copy, and what not to
- Copy: a new picture every 3-4 s; recurring characters and sets; real motion on as many shots as possible; one locked
  art style; voice-led cuts; a cold open that states the paradox or the stakes within 30 s; analogies; a callback ending;
  sourced descriptions.
- Improve on: loudness (master to -14 LUFS, not -24); add subtle music under the two music-free styles only if the
  user wants (their references have none).
- Never copy: their names, channel branding, logos or exact titles. A real company's logo (the Buffett video shows
  McDonald's and Coca-Cola marks) becomes a generic look-alike ("a red cola can", "a fast-food counter").
