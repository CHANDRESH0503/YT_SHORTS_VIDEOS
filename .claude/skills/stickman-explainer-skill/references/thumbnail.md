# The thumbnail: make them tap

The cover is seen for a fraction of a second, small, in the Shorts feed, search and the channel grid, next to other
videos. It has one job: make a viewer **curious enough to tap**. It is the most important part of the upload pack: treat
it as a design task, not a screenshot.

## What makes a stickman cover get tapped
1. **One big, clear subject.** The product (or its dramatic moment) fills the middle third of the cover. Use
   `--zoom=1.2-1.6` (and `--dx`) so it is big; nothing small and busy. If you can't name the subject at phone size, zoom.
2. **Drama or surprise in the picture.** The most extreme moment of the video: the BOOM, the flame, the frost, the spark,
   the thing breaking, the impossible-looking step. Never a calm, finished, "everything is fine" frame.
3. **The host's emotion, readable.** He is fully in frame, near the subject, reacting big (scared, blown back, sooty,
   dizzy, shocked, pointing). His face and pose must read at feed size.
4. **A curiosity gap, not the answer.** The cover asks or teases; the video answers. Pair the product with something
   surprising ("Bike + firecracker", "the fridge is a pump", "there is fire inside"). Never show the explanation.
5. **Few, huge words.** Title lines: 2-5 words in all (line 1 short white, line 2 the big yellow key word or question).
   The red hook tag: 3-6 words, the surprise ("It starts with a firecracker!"). Nothing else written on the cover.
6. **Contrast.** Bright subject on a darker surround; the title over the dark top fade; warm glow (fire, light) against
   the cool background. No two yellows fighting; no text over the subject or the host's face.
7. **Language.** Tamil covers in Tamil script, but everyday English product words stay in English letters ("Bike
   எப்படி ஓடுது?"). English covers in capitals for line 1 and 2.
8. **Honest.** The moment shown is in the video, and the promise is what the video delivers. No fake shock.

## How to make it
1. From the QA contact sheet, list **3 candidate moments** (usually: the opening blast, the most dramatic build step,
   the finished product working with the host reacting).
2. Render each with its own text idea:
   `node tools/capture.mjs thumb <t> "<line 1>" "<line 2>" "<hook tag>" renders/thumb-a.jpg --zoom=1.3`
   (`--shift=N` moves the frame down under the title, default 170; `--dx=N` slides it sideways, + = right). Each also
   writes `renders/thumb-a-phone.jpg` (270 px wide, the size it really competes at).
3. **Judge the phone copies side by side** (tile them: `ffmpeg -i a-phone.jpg -i b-phone.jpg -i c-phone.jpg
   -filter_complex hstack=3 renders/thumb-compare.jpg`), against the checklist below. Pick the winner; tweak it once
   (zoom, frame time ±0.2 s for a better pose, shorter words).
4. Copy the winner to `renders/thumbnail.jpg`, look at it full size (text not clipped, no subtitle burned in, badge
   clear), and check it is under 2 MB. Delete the losers' files or leave them in `renders/` (never outside the repo).
5. In the final message give the path and one line on why this one wins.

## Checklist (at phone size, every item a yes)
- In one second, can you tell what the product is and that something surprising happens?
- Is the host fully visible and his reaction obvious?
- Can every word be read at 270 px wide? Five words or fewer in the title lines?
- Does it raise a question that only watching answers?
- Is nothing important under the bottom badge or cut by the edges?
- Would it stand out next to other Shorts (bright, bold, not grey or cluttered)?
If any answer is no, fix it before sending.
