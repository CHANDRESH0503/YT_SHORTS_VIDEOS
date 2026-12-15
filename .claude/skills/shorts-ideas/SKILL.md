---
name: shorts-ideas
description: Research the internet and the channel's own numbers to propose the next YouTube Shorts for What's In - Tamil, each with a title, a hook, a beat-by-beat content outline and checked sources, and each with its own storyline so the channel doesn't read as repetitive (inauthentic) content when it applies for monetisation. Use whenever the user asks for shorts ideas, video ideas or topics, "what should we make next", "give me more ideas", upcoming or trending shorts, a content plan or calendar, ideas that are safe for monetisation or not repetitive, or asks the same in Tamil / Tanglish (அடுத்து என்ன video பண்ணலாம், next shorts idea sollu), even if they don't mention research. This skill only plans topics; stickman-loop-shorts and stickman-explainer make the video.
---

# Shorts Ideas

Output: a ranked list of Shorts the channel should make next, each with a **title** and its **contents**, backed by
today's channel numbers and by web research, and different enough from each other and from past uploads that the channel
doesn't look templated to a YouTube monetisation reviewer (`references/originality.md`, read it every time). It stops at the outline: the full script, voice and build belong to the
production skills and their approval gates.

Defaults if the user gives none: **8 ideas**, any theme, for the next 2-3 weeks. A theme, count or date in the request
wins. Don't ask questions before starting.

## 1. Read what the channel's numbers say (look only)
The user's YouTube Studio is usually open and signed in in **Safari**:

```bash
bash <this skill>/scripts/read_studio.sh
```

It opens its own tab, prints the Shorts list (published and scheduled) and the per-video table, and closes the tab.
It changes nothing in Studio; keep it that way. The Research and Comments tabs have failed to load in Safari before,
so don't spend time on them. If the script fails (Safari closed, signed out, "Allow JavaScript from Apple Events"
off), carry on with web research and say at the top of the answer that the ideas aren't based on live numbers.

Work out from the live table, not from memory or old notes:
- **Winners:** high views **and** high stayed-to-watch, average viewed or subscribers gained. Say what they share
  (object type, danger, length, format). Reuse what made people care, never the storyline: copying a winner's beats
  onto a new object is what YouTube calls repetitive.
- **Weak:** low stayed-to-watch or average viewed. Say what they share, and don't propose more of it unless the idea
  fixes the cause.
- A Short only a day old isn't comparable with a two-week-old one; say so when you lean on it.

Example of the reading, as of 2026-12-15 (re-derive it, it will change): vehicles in danger, a simple object growing
into a big machine (plane from a cycle) and a live rescue operation (tiger) won; appliances whose action is invisible
heat (AC, fridge) were weak.

`RETENTION.md` in the repo root holds the user's retention targets; its topic plan is older than the current numbers.

## 2. List what is already made, and how it was told
Never propose a repeat, of a topic **or** of a way of telling it. Collect topics from the Studio Shorts list, `projects/*/script.json` (`title`, `topic`) and
the Short entries in the session memory. A real sequel ("plane engines stop" after "how a plane flies") is fine; label
it as one. A project that is built but missing from the Studio list is an upload waiting: mention it in one line.

Then write the **ledger**, one row per Short for the 10 newest (scheduled included) and the 5 most viewed, since those
are what a reviewer opens: topic · physics or process · story shape (the table in `references/originality.md`) · title
form · opening danger · ending. The titles and descriptions in the Studio list are enough to fill it; mark a cell "?"
rather than guessing. Count what is overused. Section 4 checks every idea against this.

## 3. Research the internet
Use WebSearch (`standard` mode first, `extended` when results are thin or old). Run the searches together, counting
dates from today:

- **Timely:** Tamil Nadu and India news from the last 7 days that has a physical "how" behind it (rescue, accident,
  weather, launch, big machine).
- **Coming up:** the next 1-4 weeks: festivals, season (monsoon, summer heat), school events, confirmed launches.
  A seasonal Short should go up a few days before the date, so give the publish-by date.
- **What the niche watches:** recent high-view Tamil explainer Shorts, especially from the channels Studio shows the
  audience watching. Borrow the curiosity, never the script, title, outline or art.
- **Evergreen:** everyday Indian things people use and don't understand: how it's made, what's inside, what to do
  when it fails.

Then verify. For each idea you keep, **open a source** (WebFetch, or the `web-fetch` agent) for the facts the video
depends on: a search summary is not a check. Prefer government and official bodies (Indian Railways, ISRO, RBI, FSSAI,
BIS, IMD, NDMA, the gas and power companies), then manufacturers and universities.

- **Safety / "what to do" ideas** can get someone hurt if wrong. They need an Indian official source or a clear flag
  "verify before scripting". A step that sources disagree on stays out of the title and hook, and the disagreement is
  noted.
- **Live news** changes before the Short is out. Pick the lasting angle (how a tranquiliser dart works, not whether
  the tiger was caught) and never state an unconfirmed outcome.
- Skip party politics, religious disputes, crimes against people, and anything that targets a real person.
- Search about topics only. The user's name, email and channel numbers never go into a query.

## 4. Filter and rank
Keep an idea only if all of these are true:
1. **It can pass `../stickman-loop-shorts/references/hook-checklist.md`** (read it). If frame 1 would be a calm scene,
   find a moving, high-stakes opening or drop the idea.
2. **It can be drawn** in 2D code with the stickman acting inside it, and the key action is visible.
3. **The facts hold up** (section 3).
4. **It suits the audience** Studio shows (age, family viewing on TV, India and Sri Lanka), as of today.
5. **It passes all six idea tests in `references/originality.md`** against the ledger. Choose the story shape before
   writing the beats.

Rank by: how different the story is from the ledger **and** how much of a winner's appeal it keeps (stakes, scale,
a thing people touch daily), then timeliness, then how strong frame 1 is. Include one or two ideas outside the winning
patterns, labelled **test**, so the channel keeps learning.

Then put the list in publish order and run the **batch test** from the same file (shapes, titles, openings, endings).
Rebuild or replace what fails before answering; don't send a failing list with a warning on it.

Pick the format per idea:

| format | length | fits | made by |
|---|---|---|---|
| Loop Short | 55-60 s | emergencies, how it's made, how it reaches us, one surprise | `stickman-loop-shorts` |
| Explainer | 2:00-2:15 | how a machine works, built one problem → fix at a time | `stickman-explainer` |

An explainer is always the build-it shape, so it uses up that shape's places in the batch. A loop can carry any other
shape: hook, stakes and loop line stay, the middle changes.

## 5. What to answer
Answer in chat, in the user's language. Start with 3-4 lines on what the numbers say (with the figures) and 1-2 lines on what
the ledger shows is overused, then a summary table in publish order (#, title, format, story shape, why now, publish
by), then one block per idea:

```markdown
### 1. <Tanglish title + emoji>   (loop 55-60 s | explainer 2:00-2:15)
**Why now:** <the channel figure or trend it builds on, with link>
**Story shape:** <shape> · **New here:** <the one thing no earlier Short taught>
**Not a repeat because:** <nearest past Short, and what differs in story, opening and ending> · **Ours:** <own angle>
**Hook (0-3 s):** picture: <frame 1> · line 0: "<≤ 12 words>" · key word: <one> · sound: <one> · host: <reaction>
**Contents:**
<5-8 numbered beats: what we hear (the idea of the line) and what we see>
**Key facts:** <fact — source URL>
**Check before scripting:** <risk or open point, or "none">
```

- Titles and line 0: Tamil script with everyday English words in English letters ("Plane Engine நின்னா கீழ விழுமா? ✈️").
  Titles promise exactly what frame 1 shows.
- Vary the title form across the list; "X எப்படி வேலை செய்யுது?" is already worn out on this channel.
- Beats for a **loop:** hook, stakes, the middle in its own story shape (at most 3 parts, and not announced as "3 steps"
  unless the shape is Steps), an ending that suits it, a loop line that leads back to frame 0. No greeting, subscribe line or outro.
- Beats for an **explainer:** finished product doing the surprising thing, the one physical idea by 0:10, problem → fix
  steps (first fix by 0:30), the working run-through. No subscribe line or end card.
- Facts you couldn't open and confirm are marked **unverified**, never written as fact.

After the blocks, add a **Repetition check** of 2-4 lines: shapes used and how many of each, title forms, what still
looks similar, and the plain reminder that this lowers the risk but only YouTube's reviewer decides. If the user asks
about applying for monetisation, use the last section of `references/originality.md`.

End with the **top 3** and one line each on why, list the sources as links, and offer to start one of them. Don't
create project folders or voice anything from this skill.
