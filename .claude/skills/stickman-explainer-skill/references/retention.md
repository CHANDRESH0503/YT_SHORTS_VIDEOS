# Keep them watching: no reason to swipe in the middle

A 2-3 minute Short loses most viewers in two places: **the first 3 seconds** (the hook) and **the middle**, wherever a
question has been answered and no new one is open yet, or the picture stops changing. Every rule here closes one of
those gaps. They are written for this style (problem → fix chain, one world, the acting host); they never replace it.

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
- Frame 0 is already moving and dramatic (the BOOM); no greeting, no logo, no slow push-in from black.
- Line 0 is short and makes a claim the viewer can't yet believe ("This blast is inside every bike!"): the
  **main question** ("how does a blast become a bike?") is open from second 1 and closes only at the end.
- Line 1-2 says the journey once, in the topic's own words, so the viewer knows what they will get by staying
  ("Let's build a whole bike, starting from just this."). Once, specific, never a stock signpost.
- The cover / title promise and the first frame show the same thing: a viewer who tapped for the firecracker sees it
  at once.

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
- The run-through is the riskiest part: viewers who feel they already understand will leave. Keep it **under 30 s**,
  with the machine running at full energy, the camera moving on every named part, and each stage a visible action
  (not a recap of words). Tease it once early ("at the end, watch all of it fire together").
- After the payoff, the ending (the "ready!" line + subscribe) stays **under ~14 s**. No summary, no "that's how…".
- **Loop-friendly last frame**: the final second echoes frame 0 (the same framing, the same object, the finished
  product doing the hook's action), so an auto-replay feels like one continuous video. Replays count as watch time.

## 8. Words on screen (sound-off viewers)
Many viewers start a Short muted. English subtitles (2-3 words, one yellow) already carry the line. Tamil has no
subtitles, so the **pills must carry the story**: every ✗ pill is readable as the question on its own ("Who lights
it?"), and every ✓ pill names the answer.

## 9. After upload: learn from each video
After 48 h, look at the Short in YouTube Studio and note in the project's `data/notes.md`:
- **Viewed vs. swiped away** (a low viewed share = the hook / first frame / cover promise was weak);
- the **retention graph**: the second of every sharp drop, matched to the line in `data/transcript.md`. A drop right
  after a ✓ naming = a closed loop with nothing open; a drop during a long line = a static stretch.
Bring repeated drop patterns back into this file.

## Sources (read Dec 2026; creator and tool-maker guidance, numbers unverified)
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
