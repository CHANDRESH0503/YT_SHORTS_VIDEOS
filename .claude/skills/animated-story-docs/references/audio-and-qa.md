# Audio and QA

## Voice
- **sarvam** (default since 2026-12-03): Sarvam AI Bulbul `bulbul:v4-flash`, speaker `girish_en_documentary` (deep male
  documentary voice) for every style, paced per style in `config.json → styles.<style>.voice.sarvam` (script.json
  `voice.speaker` / `voice.pace` override). Calibrated 2026-12-03 on a story paragraph: pace 0.9 ≈ 151 wpm, 1.0 ≈ 163,
  1.1 ≈ 181, 1.2 ≈ 194, 1.3 ≈ 228. The style paces are epic-myth 0.82 (~140), doodle-biz 1.13 (~185) and ink-chronicle
  1.24 (~200). Requests are ≤ 2,400 characters, split at sentence ends. Word timings come from Sarvam speech-to-text in
  ≤ 28 s windows (code shared with bilingual-3d-shorts `tts_providers.py`). Costs prepaid credits (~₹2 per 1,000 chars +
  ~₹0.5 per minute of STT; a 15-min script ≈ ₹30). Audition: `voice.py sample "<a real paragraph>" --style <style> --out /path.mp3`.
- **edge** (free fallback): free, no account, no length limit, real per-word timings, one take for the whole film.
  Unofficial service: it can change without notice, and its commercial terms are unclear. Tell the user before they
  monetise. Calibrated rates (2026-11-28, measured on reference paragraphs): AndrewNeural -20 % ≈ 153 wpm,
  ChristopherNeural +26 % ≈ 185 wpm, BrianNeural +4 % ≈ 191 wpm. Audition: `voice.py sample "<a real paragraph>"
  --style <style> --provider edge --out /path.mp3`, `voice.py voices` for others. The *Multilingual* voices return no audio.
- **elevenlabs** (optional): better acting, but the free tier is ~10k characters/month (a 9-min script ≈ 7.5k, a 20-min
  one ≈ 22k) and non-commercial with attribution. Sent in ≤ 9,500-character pieces. Check the characters at Gate 1.
- No other paid provider, and none that needs a billing account, even inside a free tier (the user can't have one).
- After rendering, check the printed wpm against the style and the longest pauses. Fix stalls by editing `say` text
  (join fragments), never by rendering sentence by sentence.

## Music, ambience, sfx
- Music comes from `bilingual-3d-shorts/assets/music/<mood>/` (curious, mystery, tension, upbeat) or a project file
  (`music: {"file": "music/x.mp3"}`). It loops with 1.2 s fades, sits at -21 dB and ducks 7 dB more under the voice.
  Only royalty-free tracks with a licence you can show (see that folder's LICENSES.md).
- Ambience beds (`ambience` on a shot: wind, river, night, outdoor, room-hum) at -27 dB.
- Sfx on actions and gags (`sfx` with `word`): thunder, shing, steps, splash, flame, crackle, boom, pop, ding, whoosh,
  shimmer, paper, gavel, bell. 1 every 10-20 s is plenty in long-form; a whoosh is added automatically on dissolves,
  dips and title cards.
- The whole mix is normalised to **-14 LUFS, true peak -1.5 dBTP** (two-pass loudnorm).

## Visual QA (Stage 9, do all of it)
`qa.py <slug>` must PASS (size, fps, duration, loudness, peak, no placeholder stills). Then look:
1. `qa/contact.jpg` (one frame per 10 s): one art style throughout? Characters on-model? No blank or placeholder frames?
2. Watch the cold open (0:00-0:45) at full size with sound. Does frame 1 already intrigue? Does the voice land the
   question by ~0:25?
3. Spot-check 5 random minutes: cuts land on words, captions are readable and never cover a face, lower thirds and
   badges appear on time, clips don't morph, and there's no visible watermark.
4. Listen once end to end at 1.25×: no stalls, music never fights the voice, sfx aren't too loud.
5. The WARN lines: frozen stretches (a long held clip frame), black stretches, too few motion clips, long shots.
Fix by editing `script.json` (shot splits, moves, fx), re-running `timeline.py`, then rendering only what changed
(`render.py --from/--to` to check, then a full render; chunks resume).

## Disk (this Mac has ~2 GB free)
- A 1080p render runs ≈ 25 MB per minute plus ≈ 11 MB per minute of `build/mix.wav`; chunks are deleted after the
  concat. Keep ≥ 1.5 GB free (`render.py` refuses below it).
- Film grain is off on purpose: per-frame grain made files 9× bigger.
- After delivery: delete `build/chunks*`, `build/range.mp4` and previews; keep `final/`, `script.json`, `images/`,
  `clips/`, `audio/`.
