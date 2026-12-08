# Keep them watching: no reason to swipe in the middle

A 2-3 minute Short loses most viewers in two places: **the first 3 seconds** (the hook) and **the middle**, wherever a
question has been answered and no new one is open yet, or the picture stops changing. Every rule here closes one of
those gaps. They are written for this style (problem → fix chain, one world, the acting host); they never replace it.

## 0. What this channel's own numbers say (What's In - Tamil, Studio, Nov 10 - Dec 7 2026)
The full analysis is `YT_VIDEOS/RETENTION.md`; it outranks the generic advice below wherever they differ.
- **~96 % of views come from the Shorts feed** (2.4 % search). The first frame decides more than the cover does;
  the cover still matters for search and the channel grid (7.2 % CTR).
- Channel baseline: 66.0 % stayed to watch, 0:58 average view, 45.6 % average viewed, 7.3 net subs per 1,000 engaged views.
- **Best openings:** RO Purifier (71.7 % stayed to watch, 1:35) and Borewell (1:15 average view, 67.1 % viewed, 1:53,
  ~70 % of viewers still there at 0:30). **Worst:** Car Engine (21.3 % viewed, ~25-30 % left at 0:30): the opening
  spark was not tied tightly enough to the moving wheel. The gap is inside the first 30 s, not at the end.
- **Water systems earn subscribers:** Water Pump made 15.5 net subs per 1,000 engaged views, twice the baseline. When
  the user asks for topic ideas, offer water systems first (check valve, tank float valve, and so on).
- Shorter did better: the two best-viewed videos are under 2:00, the 2:20-2:46 ones sit at 21-41 % viewed. Within the
  2-3 minute rule, **aim for 2:00-2:15**.
- These are one month of data and single-video results: treat them as hypotheses, and update this section after each
  batch review (section 9).

## 0a. The opening timeline (the edit checkpoints from the report; check every script against them)
| time | what the viewer sees and hears |
|---|---|
| **0:00-0:03** | **The title's object is already doing something surprising** (the motor stops and the water column still holds; the wheel spins). Line 0 **asks the same specific question as the title** ("Motor OFF ஆனதும் தண்ணி ஏன் கீழே விழல?"). |
| **by 0:10** | **One real cause → effect, in close-up** (the check valve flap slams shut against the back-flow; the spark pushes the piston). Start the explanation from this physical idea; the finished product at 0:00 was only the preview. |
| **0:10-0:30** | **The first problem, the part that fixes it, and the visible change it makes.** Short step pills (✗ / ✓) so the sequence reads with the sound off. |
| **middle** | The partial build **does something useful** at each step, and the next problem shows as the previous fix lands, in the same world and camera. |
| **final 15-25 s** | The assembled machine **runs one complete cycle** (the run-through) and the video **ends on the working result**: no subscribe end card, no subscribe line. |

For a chain product (an engine: spark → piston → crankshaft → wheel), the close-up must **connect the first cause to
the thing the viewer saw in frame 0** (the moving wheel) as one visible chain before the build begins; a spark that is
not yet tied to the wheel is where Car Engine lost viewers.

What the research says (Dec 2026, see Sources): the advice from creators and tool makers agrees on the direction
(open curiosity early, re-open it before every natural exit, keep the picture changing, pay off in the middle, keep the
ending short and loop-friendly, captions on). Their numbers (1.5-2 s per visual change, "70 % viewed", "+25 % with
captions") are unsourced heuristics, so this file uses them as targets, not facts. YouTube's own signal to watch is
**Viewed vs. swiped away** (Studio → the Short → Analytics → Reach) and the **retention graph**.

## 1. The swipe test (apply to every line of the draft)
Ask at every line: *"If I swiped now, what would I miss?"* There must always be an answer the viewer can feel:
a problem on screen still unsolved, a part still missing, the machine not yet running. The chain gives this for free
**only if a new problem opens before the old one is fully closed**. The dangerous moment is right after a ✓ part is
named: the viewer is satisfied. So:
- **Close one, open the next in the same breath.** The line after "This is the piston." is already "But…", with the
  new trouble visible on screen during or right after the naming (the piston slams down, but the wheel doesn't turn).
  No idle line between a fix and the next problem.
- **The problem is shown, not just said.** Gas escaping, the engine glowing red, smoke trapped: a picture of trouble
  is a stronger open loop than words.
- **Never more than ~20 s without a new ✗ problem, a question or a big moment** (`estimate.py` warns at 22 s).
  If a step needs longer, split it into two problems.

## 2. The hook (0-3 s) promises the whole video
- Frame 0 shows **the title's object already doing something surprising** (section 0a); no greeting, no logo, no slow
  push-in from black. The template's cracker-first opening predates this rule.
- Line 0 **is the title's question**, short and specific ("Tank full ஆனதும் தண்ணி எப்படி நிக்குது?"): the **main
  question** is open from second 1 and closes only at the end, when the run-through answers it.
- By 0:10 the camera has pushed into the one physical idea, shown as a real cause → effect in close-up; the build
  starts from it. Line 1-2 may say the journey once, in the topic's own words; never a stock signpost.
- The title, the cover and the first frame show the same object: a viewer who tapped for the tank sees the tank at once.

## 3. Stack questions, then pay them off in order
- Keep **one big question** open the whole video (how does X become the product?) and **one small question** open at
  any moment (the current ✗). Open a third only for a tease ("and one tiny part decides how fast you go").
- Close the newest question first; close the big one last, in the final 20 % (the product works, the host uses it).
- **A tease must be paid.** If line 4 promises "one part makes it 10 times stronger", that part must arrive and the
  10× must show. A broken promise teaches viewers to swipe next time.

## 4. A payoff in the middle (35-65 % of the video)
The middle is where curiosity fades. Put a **real reward** there: the first time the half-built machine actually works
(the piston slams and the crank spins, the first cold breath of the fridge), with a `beat` so it plays alone, a hard
sound and a host reaction. `estimate.py` warns when no beat falls in this window. A second, smaller payoff around 75 %
keeps the run into the run-through alive.

## 5. The picture changes every 2-3 seconds
No camera cuts in this style, so the changes come from inside the one world. Something new happens at least every 2-3 s:
a part drops in, the camera pushes or glides, the pill flips, a callout draws, the host acts, a flow or glow starts.
- **A line longer than ~8 s of talk is a static stretch**: split it so the picture changes with each half
  (`estimate.py` warns).
- **Rotate the kind of reset**: camera move, host gag, a sound hit, a sudden pause (beat), a colour change (red-hot,
  frost blue). The same move every time stops working.
- **Host gags fall on the slow spots.** The middle third and the step right before the run-through get one each, on top
  of the one every 2-3 steps.

## 6. Sound as a reset, not wallpaper
- A sound effect on every action, but the **big hits only at decision points** (the blast, the first run, the reveal);
  if everything booms, nothing surprises.
- A beat is a sound moment: the effect fills it, never silence. A brief drop of the music bed right before a big
  moment makes it land.
- No dead air: gaps between lines stay ~0.3 s except at beats (`estimate.py` warns above 0.7 s).

## 7. The run-through and the ending are short
- The run-through is the riskiest part: viewers who feel they already understand will leave. It fills the **final
  15-25 s**, with the machine running at full energy, the camera moving on every named part, and each stage a visible
  action (not a recap of words). Tease it once early ("at the end, watch all of it fire together").
- The video **ends on the working result**: one short "ready!" line (under ~8 s) while the product works. **No
  subscribe line and no subscribe end card** (the channel's report); the subscribe ask lives in the description.
  No summary, no "that's how…".
- **Loop-friendly last frame**: the final second echoes frame 0 (the same framing, the same object, the finished
  product doing the hook's action), so an auto-replay feels like one continuous video. Replays count as watch time.

## 8. Words on screen (sound-off viewers)
Many viewers start a Short muted. English subtitles (2-3 words, one yellow) already carry the line. Tamil has no
subtitles, so the **pills must carry the story**: every ✗ pill is readable as the question on its own ("Who lights
it?"), and every ✓ pill names the answer.

## 9. After upload: measure at 24 hours and 7 days, then decide
In **Studio → Insights → Advanced mode**, compare each Short at its **first 24 hours** and **first 7 days**, and write
both into the project's `data/notes.md`:

| checkpoint | views | engaged views | stayed to watch | avg view | avg viewed | net subs | subs / 1,000 engaged | Shorts-feed share | curve at 0:10 | curve at 0:30 | biggest early drop (s → line) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 24 h | | | | | | | | | | | |
| 7 days | | | | | | | | | | | |

- Subs per 1,000 engaged = `1000 × net subs ÷ engaged views`; leave it blank when engaged views are 0. Compare on
  **engaged views**, not views (public Shorts views also count starts and replays).
- From the video's **Audience retention** report: read the curve at 0:10 and 0:30, and match the biggest early drop to
  its shot and its line in `data/transcript.md`. If the curve is still processing at 24 h, write "pending" and check
  again at 48 h. If Studio only shows "since upload", label the real date range.
- A drop right after a ✓ naming = a closed loop with nothing open; a drop during a long line = a static stretch.

**Starting targets**: 68 % stayed to watch · 60 % on the curve at 0:30 · 1:00 average view · 50 % average viewed ·
at least 7 net subs per 1,000 engaged views.

| 7-day result | next decision |
|---|---|
| stayed to watch below 68 % | change the first frame and the first line on the next comparable Short |
| stayed to watch ≥ 68 % but the curve is below 60 % by 0:30 | replay the biggest early drop; move the first demonstration earlier or cut the setup that delays it |
| both water Shorts meet the subs target and one meets the 0:30 target | make another water-system Short |
| retention meets the targets but engaged views are low for the batch | check the Shorts-feed share and repeat the topic once before dropping it (one upload is an early signal) |

**Batch review**: when every Short of a batch has 7 days of data, keep the opening and first demonstration that worked
across **several** uploads as the default for the next batch, and write it into section 0 / 0a. A single-video result
stays a hypothesis for the next test.

## Sources
YouTube's own (ranking signals: the choice to watch, average view duration, average percentage viewed):
- Shorts search and discovery https://support.google.com/youtube/answer/11914225
- Audience retention (dips, processing) https://support.google.com/youtube/answer/9314415
- Advanced mode comparisons https://support.google.com/youtube/answer/16766491
- Shorts views and engaged views https://support.google.com/youtube/answer/10059070
- Jenny Hoyos and Todd Sherman interview (first-second hook, mini story)
  https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/

Creator and tool-maker guidance (read Dec 2026; numbers unverified):
- vidIQ, How Does the YouTube Shorts Algorithm Work in 2026? https://vidiq.com/blog/post/youtube-shorts-algorithm/
- Buffer, The Creator's Guide to YouTube Shorts Analytics (viewed vs swiped away)
  https://buffer.com/resources/the-creators-guide-to-youtube-shorts-analytics
- ContentStudio, YouTube Shorts analytics: retention, swipes https://contentstudio.io/blog/youtube-shorts-analytics-guide
- Aibrify, YouTube Shorts retention curve playbook https://aibrify.com/en/blog/youtube-shorts-retention-curve-playbook
- Socialync, Open loops (stacking, payoff in the final 20 %) https://www.socialync.io/blog/open-loops-in-content-2026.md
- CapCut, Pattern interrupt technique for short-form video
  https://www.capcut.com/create/pattern-interrupt-technique-short-form-video
- OpusClip, Ideal YouTube Shorts length and format for retention
  https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention
- Uppbeat, How to increase audience retention on YouTube
  https://uppbeat.io/blog/youtube-growth/youtube-analytics/youtube-audience-retention
