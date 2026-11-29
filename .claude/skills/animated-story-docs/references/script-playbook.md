# Script playbook

The script decides retention. The visuals only keep up with it. Write for the ear, and write so every sentence can
be drawn.

## 1. Research (Stage 1)
- Read primary sources when they exist (scripture chapters in public translations, company letters and filings,
  standard histories). Popular retellings are where errors live. The Epic Myth reference earned its comments by citing
  chapter and verse, and by saying what it *could not* verify.
- Collect into `research.md`: 15-30 sourced facts (URL each), a dated timeline, the people (role, want, obstacle), the
  turns (each "but … / therefore …"), 4-8 numbers to make concrete, the myths/wrong answers to test, an everyday analogy
  for each hard idea, and **accuracy flags** (contested claims, legend vs record, figures that vary by source).
- Living people and contested topics: state only documented facts, mark legend as legend ("tradition says",
  "according to legend"), and avoid medical, legal or financial advice (say "this is not advice" when it comes near).

## 2. Pick the structure
| Structure | Use for | Spine |
|---|---|---|
| **Question investigation** (epic-myth) | "Why didn't X…?", "Was Y real?", paradoxes | paradox → the rule → the story that makes it itch → test answers 1-3 (each with a verdict) → the real answer → a reflective line |
| **Life story** (doodle-biz) | a person or company, start to now | absurd contrasts → stakes → childhood quirk → first lesson → rejection/setback → mentor → rise (3-5 deals or wins) → near-disaster → the time everyone doubted them → vindication → the person today → "the real secret" in 5 rules → callback image |
| **Civilisation arc** (ink-chronicle) | a country, empire or idea across eras | superlative claim + contrasts → the central question → origin myth → the organising idea → era after era (each a mini-story) → the low point → the rebirth → "when you look at X today…" with 3 callbacks |

## 3. Length and budgets
- words ≈ minutes × the style's wpm (epic-myth 140, doodle-biz 185, ink-chronicle 200). Shots ≈ seconds ÷ the median
  shot length (3.7 / 3.1 / 3.5 s). So a 9-min Epic Myth is ≈1,260 words and ≈145 shots, and a 13-min Doodle is ≈2,400
  words and ≈250 shots.
- Pick the length the story needs (8-20 min). Past 8:00 YouTube allows mid-rolls, but never pad.
- Chapters: 5-9, each 60-180 s, with a 2-5 word title (they become the description's timestamps).

## 4. The cold open (first 30-45 s): it decides the video
- Sentence 1 is the strongest true fact, paradox or contrast, ≤ 20 words. **No warm-ups** ("In this video", "Hey guys",
  "Welcome back", "Did you know"); `doc.py validate` rejects them.
- Give the stakes or the question in plain words by ~0:25.
- The promise: what we'll do and why it pays off ("we test every popular answer against the texts"; "we're going
  through the entire history of…").
- Then the title card (epic-myth: a `kind: title` shot with `hold` 1.2-1.8 s) or straight into chapter 1.
- Each cold-open sentence is its own shot; the first 6 shots get image-to-video priority (prompts.py orders them first).

## 5. Keeping people watching
- **Re-hook every 30-60 s:** "Here's where it gets interesting", "But here's the twist", "careful though", "Now notice
  what the boon does *not* say", "Here is the most incredible detail". Vary them; never repeat one.
- **Open loops:** raise a question you answer two chapters later ("Remember that word. It's gonna come up a lot.").
- **Callbacks** pay loops off and give the ending its weight (the Coke bottles, the turtle shells).
- **Concrete numbers:** per person, in everyday things, in comparisons ("an eighth of a dollar less").
- **Analogy at every hard step:** rock-paper-scissors, a relay baton, a moody business partner.
- **Verdict lines** after each test or turn: short and rhythmic ("Retired, yes. Unable, no.").
- doodle-biz only: a joke or aside every 10-20 s, often a one-word beat on its own shot ("Ouch."). Keep them kind.
- A subscribe ask, if any, once at 35-45 % and phrased as part of the story, plus a comment prompt at the end that
  asks for something specific (a source, the next topic).

## 6. Writing the narration
- Write the whole narration as plain paragraphs first and read it aloud. Then split it into shots.
- Sentences of 6-20 words; vary the rhythm; short punches after long builds.
- Spoken style: contractions (doodle-biz, ink-chronicle), no parentheses, no lists read as lists, numbers as people say
  them ("about 1,200 years ago", "$11 and three-eighths"). Spell names as they should sound if the voice trips.
- Every sentence must be drawable. If you can't picture the shot, rewrite the sentence.
- Introduce every person before using them, with a role tag ("Jamadagni's son", "a failed student named…").

## 7. Ending
- Restate the answer or the arc in one breath (rejected answers, or the life in 4 beats).
- One reflective or universal line the viewer keeps.
- A callback to an image from the cold open.
- A specific comment prompt; at most one short subscribe line.

## 8. Splitting into shots (Stage 2b)
- One shot per clause or sentence, 1.5-6 s of speech (3-4 s typical). `say` texts concatenated must equal the
  narration exactly. The voice reads them as one take.
- Cut where the picture should change: a new subject, place or time, or a reaction.
- Give the big reveals their own short shot (a face close-up on "was human.").
- `hold` (0.6-1.8 s) after a reveal, on the title card, and at chapter starts in epic-myth. Elsewhere rarely.
