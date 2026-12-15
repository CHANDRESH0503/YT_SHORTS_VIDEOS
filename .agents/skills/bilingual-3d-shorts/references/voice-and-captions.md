# Voice & captions

## Natural bilingual narration

1. **Write for speech.** Read each English and Tamil draft aloud before locking it. Transcreate Tamil in the register a fluent speaker would use to tell this story. Shorten clauses that are hard to say in one breath. Make a pronunciation list for names, places, unfamiliar terms, and numbers.
2. **Audition and direct the read.** Prefer a recorded human performance when the project has access to a suitable narrator. Apply the same direction to synthetic voices. Audition a representative passage in each language before doing the full take. Use the hook and one tonal turn for a Short, or about 30–45 seconds for a long video. Include a quiet line, a shift in emphasis, and a proper name where the script has one. Listen with the picture off. Mark where a thought needs a breath, which word deserves stress, and where the scene should speak for itself. Keep performance notes separate from the text sent to speech synthesis unless the provider explicitly supports them.
3. **Keep the performance continuous.** Record or generate a Short in one continuous take per language when possible. For a long video, work in complete chapters or sustained sections with consistent voice, mic distance, room tone, and level. If a line needs a pickup, redo it with the sentence before and after it so the pitch, pace, and energy can carry through the edit. Preserve breaths and pauses that help the story land. Fix distracting stalls, clipped breaths, and abrupt changes in delivery.
4. **Lock and align the voice.** Finish edits and any speed changes before aligning the spoken transcript to the final narration. For recorded takes or assembled chapters, run forced alignment against the assembled audio or verify and offset the chapter timings to that audio. The pipeline consumes `audio/<lang>/vo.mp3` and `words.json` with audio duration, word timings, and beat spans for each language. Rebuild timing, captions, chapter markers where applicable, and the picture timeline whenever the narration changes.
5. **Listen to both finished cuts.** Check the hook, turns, names, and pauses with a fluent listener where one is available. Listen through the narration on its own for flow, then check that captions, scene actions, and music follow the performance in the finished cut. Transcription and timing checks cover words and sync. Record when pronunciation or delivery still needs a listening review.

For example, read “A year later, a memorial opened at Lethpora” plainly. Then leave a beat before “It carries forty names.” The pause gives the viewer time to look at the wall.

## Providers (config.json → voice.provider; voice.<lang>.provider for one language; `voice.py … --provider` for one run)
All three write the same `audio/<lang>/vo.mp3` + `words.json` (one entry per script word, mapped to beats), so the timeline,
captions and QA don't care which one made the voice. words.json records `provider` and `timing`.

| provider | cost | Tamil | word timing | limits / catches |
|---|---|---|---|---|
| `sarvam` (**default**) | prepaid credits: ~₹2 per 1,000 chars (bulbul:v4-flash) + ~₹0.5/min STT; ₹100 free on signup | `vijay_ta_narration` (m) | `stt`: Sarvam speech-to-text (saaras:v4, word granularity) on the finished take, aligned to the script | ≤ 2,500 chars per TTS request (voice.py sends ≤ 2,400 split at sentence ends, so a Short is one take); STT sync calls ≤ 30 s, so the take is cut at pauses into ≤ 28 s windows; numerals are transcribed as digits ("5000"), `align_to_script` spreads those between matched neighbours |
| `elevenlabs` | free tier ~10k chars/month | yes | engine (per character) | ≤ 10,000 chars per request (one take ≈ 11 min); free tier non-commercial + attribution |
| `edge` | free, no account | ta-IN-ValluvarNeural (m), ta-IN-PallaviNeural (f) | engine (WordBoundary) | unofficial route to Microsoft's Edge "Read Aloud" voices: can change or stop without notice, commercial terms unclear; 24 kHz 48 kbps mono mp3; the *Multilingual* voices return no audio |

Sarvam voices chosen 2026-12-03 (config `voice.sarvam.<lang>`; male narrators like the earlier George / Prabhat / Valluvar):
- **en `girish_en_documentary`, pace 1.1** (bulbul:v4-flash): the deepest documentary-style English voice tested (median
  f0 ≈ 98 Hz). The tea Short's English script (1,137 chars) rendered as one 77.2 s take at 14.5 chars/s, 204/204 words timed.
  Runners-up: `sarang_en_narration` (as deep, slower), `shubh_en_narration` (lighter, ~120 Hz).
- **ta `vijay_ta_narration`, pace 1.05** (bulbul:v4-flash): one of only two Tamil narration personas, and the better-transcribed
  one (0.92 vs 0.86 for `gokul_ta_narration`). The tea Tamil script (1,228 chars) took 82.5 s at 14.6 chars/s, 153/153 words timed,
  and the hook landed at 2.4 s.
- No pause above `flow.max_gap_sec` in either take. A 2,799-char English text (2 requests, 8 STT windows, 3:40) timed all
  546 words. Voices were picked from STT accuracy, pitch and pace; nobody has listened to them yet. If the user dislikes one,
  audition another speaker with `voice.py sample "<line>" --lang ta --voice gokul_ta_narration --out /tmp/x.mp3`
  (`voice.py voices` lists the chosen ones and alternatives; the full persona list is on docs.sarvam.ai).
- Speakers are model-specific: a `bulbul:v3` name (e.g. `shubh`) on v4-flash returns 400 listing the valid ones.

Tested 2026-11-28 (scratch fixtures, no project):
- **edge**: a 10,260-character English take came back in one request (10:22 of audio, 2,185 of 2,185 words timed, ~4 min to render);
  13.9 KB of Tamil kept continuous, monotonic timings (last word 0.17 s before the audio end). Edge pauses ~0.85 s at a Tamil full stop,
  so the §2d flow check (`flow.max_gap_sec` 0.7) flags them: join sentences with commas, or try `voice.edge.ta.rate` "+5%".
- Before the first real render with a new provider, audition both languages: `python3 voice.py sample "<one line>" --lang ta
  --provider edge --out /tmp/x.mp3` (`voice.py voices --provider edge` lists names). chars_per_sec calibration is shared:
  the first render after a switch may land a little off the estimate, then it re-calibrates.
- Recommended (2026-12-03): **sarvam** for every new Short and long-form video, in both languages. **edge** is the free fallback
  when Sarvam credits run out (`--provider edge`). **elevenlabs** is kept for old projects only.
- Not used: Google Cloud TTS (Chirp 3 HD) needs a billing account even for its free tier, which the user can't have (2026-11-28).

## ElevenLabs (free tier, provider `elevenlabs`)
- ~10,000 characters / month. A ~45 s bilingual video ≈ 750 EN + 800 TA chars ≈ **~1,600 chars** → ~6 videos/month;
  a 90 s one ≈ 1,350 + 1,400 ≈ **~2,800 chars** → ~3 videos/month. Another reason to use the shortest length that explains it.
- **Free tier = non-commercial + attribution required.** Every `metadata_*.md` must include the attribution line
  ("Voice generated with ElevenLabs" / "குரல்: ElevenLabs") and the videos must not be monetized. Audio generated on the
  free plan stays non-commercial even after upgrading – regenerate on a paid plan before monetizing.
- Endpoint: `POST /v1/text-to-speech/{voice_id}/with-timestamps` → `audio_base64` + per-character `alignment`.
  `voice.py` groups characters into words on whitespace and maps them back to beats by word count.
- Model: `eleven_multilingual_v2` (supports Tamil, stable alignment). `eleven_v3` is more expressive; switch in
  config.json `voice.model_id` only after `voice.py sample` confirms Tamil quality + timestamps on your key.
- Free tier API can use **premade voices** only (library voices need a paid plan). `python3 voice.py voices` lists them.
  Audition Tamil before the first real video: `python3 voice.py sample "<one Tamil sentence>" --lang ta --voice <id> --out /tmp/x.mp3`
  (costs ~60 chars). Put the chosen ids into `config.json → voice.en.voice_id / voice.ta.voice_id`.
- **One take per language.** voice.py sends the whole narration (all beats joined) in a single request, so pitch, energy and
  pace stay continuous. Never render beats or sentences separately and stitch them: that is what makes AI narration sound
  disjointed. Continuity problems are then fixed in the **text** (script-playbook §2d), not in the audio.
- Settings: stability 0.50-0.52, similarity 0.8, style 0.12-0.15, speed 1.02-1.04 (2026-11-28). ElevenLabs suggests starting at
  stability ~0.5 and style 0: lower stability and higher style give more varied delivery, but the voice then swings in pitch and
  energy from sentence to sentence, which sounds like separate takes. The older lively settings (0.40 / 0.3 / 1.08), plus
  atempo, sounded rushed and uneven.
- Punctuation drives pacing: a full stop is a ~0.4-0.8 s stop, a comma or em-dash a short breath. Use full stops only where a
  speaker would really stop; join the rest (§2d). Write ALL-CAPS words in lower case.
- **Pause trimming keeps the story's breaths.** When shortening edge/neural full-stop pauses (learnings: ~0.47 s), trim only
  stalls inside a thought. Leave ~0.6-0.8 s before the `twist` beat and before the final payoff, and after the hook question:
  those pauses are where the listener catches up, and flattening every gap to the same length makes the read sound like a
  list being recited.
- Small length overruns: `voice.py` speeds up ≤6% (`max_atempo` 1.06) with `atempo` for free and rescales timings. More than that
  sounds hurried: cut words instead.
- After each render voice.py reports `hook_end_sec` and every pause > `flow.max_gap_sec`; fix the text and re-render if the
  hook ends after 4 s or the narration stalls mid-idea.
- Credits are checked before every render; a render is refused if credits are insufficient.

## Sound bed, score and sweeteners (timeline.py)
- **Ambience** (`ambience` top level or per beat): a looping room-tone bed at `audio.sfx.ambience` (0.35 of a -30 LUFS file),
  6-frame crossfades at set changes, ducked to `audio.ambience_duck` (60%) under speech.
- **Music in segments** (`music_cues`): drops, mood switches (15-frame crossfade) and stingers. A drop resumes the same track
  where it would have been (`trimBefore`), so it feels like the music held its breath, not restarted. The last segment
  plays out under the end card. Each segment keeps the speech duck curve.
- **Sweeteners**: `tick.wav` every 3 frames while a counter/gauge runs, then a pop when it lands; `subdrop.wav` under every
  flash cut (felt more than heard). `python3 sfx.py` synthesises stopgaps for all of these; real CC0 files (DOWNLOADS.md) sound better.

## Captions
- Built from real word timings (no guessing). EN: up to 3 words / 18 chars per chunk; TA: up to 2 words / 16 chars.
- Chunks break at sentence punctuation and at beat boundaries; trailing commas/periods are hidden, ?/! kept.
- **Hook title** (`hook_text`): shown from frame 0 until the spoken hook ends (2.0-3.5 s) in the overlay zone (22% height), big
  white text on a dark, yellow-bordered panel; its pop SFX is the frame-0 sound hit. Other overlays wait until it clears.
- Music stays ducked through normal sentence pauses (`flow.duck_hold_sec` 1.2 s) so it doesn't swell between sentences, and
  whooshes that land on a spoken word play at `flow.whoosh_under_voice` (45%) volume so they don't cut into the sentence.
- Style: white, heavy weight, black stroke + soft shadow, no box, pop-in spring, the word being spoken turns yellow
  (`captions.highlight_color` #FFD43B), centered at 70% height
  (keeps clear of the Shorts title/description area and the right-side action buttons).
- Tamil uses Noto Sans Tamil (Google Fonts, loaded by Remotion → Chromium/HarfBuzz shaping = correct conjuncts and vowel signs).
- Pair each `final/<slug>_<lang>.srt` with the cut it was timed to. For a translated subtitle track, translate the captions and time them against the destination cut.
