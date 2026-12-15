# SEO playbook: titles, thumbnails, descriptions and tags for Shorts

Channels: **How is this** (English) and **How is this - Tamil** (Tamil). Each language goes to its own channel, so every
field is written natively for that audience. Tamil is **transcreated**, never translated word for word.

## Title (`title`, plus 3 `title_options`)
- ≤60 chars (the hard limit is 100). The first 40 chars carry the curiosity, because mobile truncates the rest.
- It echoes the video's hook: a surprising claim, a question, or "the hidden X". It must be **true**: no promise the video doesn't keep.
- Put the main search keyword in naturally ("7-Segment Display", "crows", "fingerprints").
- No ALL-CAPS sentences (one caps word is fine), no "<" or ">", no emoji spam (0-1 emoji), no #hashtags in the title.
- Shapes that work: "Your X Is Lying To You" · "Why X Never Y" · "How X Really Works" · "X Can Do Y?!"
- **Tamil:** spoken, punchy Tamil ("…ஏமாத்துது!", "…தெரியுமா?", "…எப்படி?"). You may keep ONE English search keyword
  as people type it (7-Segment, LED, DNA). The validator requires ≥40% Tamil script.

## Thumbnail design (research Dec 2026)
**Where it shows.** A Short's cover appears on the home Shorts shelf, search, the channel's Shorts tab and subscriptions,
never in the swipe feed (there, frame 0 is the cover: bilingual-3d-shorts script-playbook §2c). YouTube asks for 9:16,
2160x3840 recommended (Help 72431); we render at that size. The shelf/search/channel card is **2:3**, so ~7.8% is cut
top and bottom (about 150 px of 1920), and it is seen **~150 px wide on a near-black UI**. Design for that size:
`qa/thumb_grid.png` shows it. (Crop and grid sizes from byso's DOM measurement and vidIQ; not official.)

**Rules**
- **One subject, big and bright.** One focal point that is recognisable in the 150 px card; enlarge it with `thumb_zoom`
  (1.0-1.6, `thumb_focus_y` = its centre height in %). A dark or muted frame disappears on the dark UI: the script warns
  below mean luma 60. Pick the extreme moment or the payoff, not a calm establishing frame.
- **2-4 words, 2 lines.** Heavy type with a black stroke; break into two lines with `|` so the words stay big (a one-line
  3-4 word text shrinks; validate warns). Exception: one line when the subject's eyes sit right under the headline (learnings).
- **One accent word on a solid plate** (`*word*`): near-black text on the hook-title yellow (`config.thumbnail.accent`),
  which pops at grid size and matches the in-video hook title, so the cover, frame 0 and title read as one promise.
- **Same promise as the title, different words.** The cover, title and opening must promise the same thing; the cover
  adds the emotion or the stakes, the title the searchable words. Never promise what the video doesn't show.
- **No clutter:** no arrows, circles, collages, screenshots or sentences. The channel badge stays small (it must never
  compete with the subject); set `config.thumbnail.badge` false to drop it.
- **Safe area:** text from 12% of the height down, nothing important in the bottom 20% (titles and buttons sit there).

## Thumbnail text (`thumb_text`)
- 2-4 words, ≤34 chars, **different from the title** (the two work together; don't repeat).
- `|` breaks lines, and `*word*` marks the one accent word (solid yellow plate). Example: `Your clock is|*LYING*`.
- Tamil: 1-3 short words, for example `கடிகாரம்|*ஏமாத்துது!*`. Long Tamil words shrink automatically.
- Write a claim or question, not a poetic title: `A Needle at|*Sea*` says nothing; `Lost at sea?|Trust a *NEEDLE*` promises an answer.
- Frame (`thumb_shot`): pick from the `frames` sheet by the design rules above. `thumb_time` (sec) grabs a frame from
  `clips/Sxx.mp4` instead (pick a late moment in an orbiting shot so the key detail is whole).

## Description
The script assembles it in this order, so write only `hook_line` and `body`:
1. `hook_line`: one line restating the hook, with the main keyword in the first ~100 chars (that's what shows in search).
2. `body`: 2-3 short lines that explain the answer (the payoff), with 1-2 secondary keywords.
3. Sources (from research.md → `sources`), the channel line, a cross-link to the other-language channel, and the ElevenLabs
   attribution (while on the free tier).
4. Hashtags (from `hashtags`).

## Hashtags (`hashtags`)
3-5 hashtags, `#shorts` first. Only the first 3 show above the title, so #2 and #3 are the strongest topic tags.
Tamil: include `#tamil` plus a Tamil-audience tag (for example `#tamilscience`).

## Tags (`tags`)
10-20 tags, ≤500 chars in total (YouTube counts commas). In order:
1. exact topic ("7 segment display", "seven segment display")
2. how/why phrasing ("how 7 segment display works", "how digital clocks work")
3. related concepts ("multiplexing", "persistence of vision", "led display")
4. broad ("electronics", "engineering", "science shorts")
5. the channel name ("How is this" / "How is this - Tamil")
Tamil tags mix Tamil and the English/Tanglish people search: "7 segment display tamil", "electronics in tamil",
"எலக்ட்ரானிக்ஸ்", "டிஜிட்டல் கடிகாரம்".
No commas, no "<" or ">", no other creators' or brands' names, and nothing misleading.

## Never
Real people, celebrities, brand names or other channels' names; clickbait that the video doesn't pay off; medical advice.
