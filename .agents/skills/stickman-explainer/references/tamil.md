# Tamil videos (natural Tanglish)

## Voice
**The voice is Sarvam AI "Aparna", the educational (edtech) persona**, in Tamil and English alike (the user set it):
`"lang": "ta"`, `"tts": "sarvam"`, `"voice": "aparna_en_edtech"`, `"sarvam_model": "bulbul:v4-flash"`.
- Sarvam has no Tamil-only Aparna; the `aparna_en_*` personas read Tamil script well with `ta-IN` (tested). Other
  personas exist (`aparna_en_companion`, `aparna_hi_customer`, `aparna_hi_kyc`) but are not used unless the user asks.
- It is **paid from the user's own key** (`SARVAM_API_KEY` in a `.env` in the project folder or a folder above it). Never
  print, log, commit or send the key anywhere else.
- Cost: `voice.py <proj> --cost` prints it without calling the API (list price bulbul:v4-flash ₹20 per 10,000 characters;
  a 32-line, 155 s script ≈ 1,800 characters ≈ ₹3.6). Voicing needs no separate yes: report the figure with the audio and
  transcript at the approval gate (SKILL.md section 2). Lines are cached in `data/tts/` (by text + voice + speed + model), so re-runs and timing changes are free;
  editing a line pays only for that line.
- Sarvam returns no word times: line times are exact, words inside a line are placed by letters and snapped to the
  pauses (~0.15 s). Key big moments to beats and line edges.
- `"speed": 1.2` is the standard (the user set it 2026-12-10). Re-check `estimate.py --dry` (aim ~125-132 s) and add a real step if the voiced length is under 120 s.
- If a word sounds artificial, the user may fix it themselves (re-record or splice that word) and hand back the whole
  file: `scripts/use_voice.py <proj> <file>` re-times everything to it (only the changed spots move); or just one line:
  `use_voice.py <proj> <clip> --line N`.
- Microsoft Edge `ta-IN-ValluvarNeural` / `ta-IN-PallaviNeural` (`edge-tts`, free, unofficial) only for a preview the
  user asks for, never for the final video.
- No voice possible: `estimate.py` (estimated timing, beats included); say so.

## Writing the script: natural Tanglish
Write the way Tamil friends actually talk when one explains something cool: everyday spoken Tamil (pechu vazhakku),
English words wherever people really say them in English, never stiff literary Tamil.
- **Spoken forms**: வெடிச்சா (not வெடித்தால்), இருக்கு (not இருக்கிறது), பண்ணுங்க (not செய்யுங்கள்), போடுவோம், வைப்போம்,
  பாத்தீங்களா?, இல்லையா?, சோ, ஆனா, இப்போ, செம, பயங்கரமா, டக்குனு, அதே ட்ரிக் தான்.
- **English words stay English, in Tamil script**: பைக், சிலிண்டர், பிஸ்டன், ஸ்பார்க் பிளக், பெட்ரோல், கேஸ், பவர், வேஸ்ட்,
  ஸ்ப்ரே, வால்வு, ஸ்டெப், ஷாஃப்ட், செயின், சப்ஸ்கிரைப். Tamil words only where that is what people say (பட்டாசு, காத்து,
  சக்கரம், மூடி, கதவு, புகை, சூடு).
- **Always Tamil script.** Romanized Tamil comes out garbled. Brand names and acronyms may stay Latin (YouTube, AI).
- **Punctuation is how the voice breathes**: commas at every pause, full stops between ideas, `?` and `!`. Every line
  ends in `,` `.` `?` or `!`. **Never `-` `–` `—` or `...`** (voice.py refuses them).
- Numbers as words (நாலு ஸ்டெப், பல தடவை, ஒரு செகண்டுக்கு).
- Pace: Aparna reads about 1.6-1.9 Tanglish words a second at 1.0x, ~1.9-2.2 at the standard 1.2x. Hook ~5-7 words (under 3 s). The 2-3 minute rule means
  roughly 225-330 spoken words in all at 1.2x (beats and outro take the rest); check with `estimate.py --dry`.

## The narration pattern (from the reference channel)
- **Second 0 is the title's question** about the object already doing its surprising thing on screen, no greeting:
  "Motor OFF ஆனதும் தண்ணி ஏன் கீழே விழல?" then a short silent beat. By 0:10 the next line shows the one cause → effect
  in close-up (the base idea), and the build starts from it. (The template's "இந்த வெடி, எல்லா பைக்லயும் இருக்கு!" is
  the older base-idea-first opening.)
- **Each step**: "ஆனா [the problem you can see]." → "சோ, [one new part and what it does]." → "இது [name]."
  e.g. "ஆனா இப்போ வெடிச்சா, கேஸ் வெளிய போக வழியே இல்ல." → "சோ, கீழ ஒரு மூடி வைப்போம். அது மேலயும் கீழயும் நகரும். இது
  பிஸ்டன்."
- Use an everyday comparison when a step is abstract ("சைக்கிள் ஓட்டும்போது, கால் கீழ அமுக்குது, ஆனா பெடல் ரவுண்டா
  சுத்துது, இல்லையா?") then "அதே ட்ரிக் தான்."
- A short line before each big moment + `beat` ("இப்போ பட்டாசு வெடிச்சா," · "ஸ்பார்க் அடிச்சதும்," · "அமுக்கி வெடிச்சா,").
- Ending: one short line on the working result ("ஒரு சின்ன பட்டாசுல ஆரம்பிச்சோம். இப்போ, பைக் ரெடி!") and the video
  ends there: **no subscribe line, no subscribe button** (the template's last line is dropped). No like break, no like /
  share / comment list. Vary the wording a little each video.
- The template's `script.json` is the full 32-line motorbike script: read it as the model.

## On-screen text for Tamil
- **No subtitles in Tamil videos** (the engine leaves them off for `lang: "ta"`; keep `"captions": "off"` anyway). Only the
  important terms, when they matter:
  - the **step pill** (`"pill": ["x" | "ok" | "dot", "..."]`): 1-3 Tamil-script words (பவர் வேஸ்ட், பிஸ்டன், யாரு பத்த
    வைப்பா?, பைக் ரெடி!).
  - **callouts** on the parts: the part's name; English letters (PISTON, SPARK PLUG) read cleanly and match the narration
    words, or Tamil script (பிஸ்டன்) if the user prefers.
  - **chips** for numbered steps and sound words (1 இழு · 2 அமுக்கு · 3 வெடி · 4 தள்ளு · பொட்... · ஆ!).
- No `cta` and no subscribe labels: new videos have no subscribe line or button.
- Key moments with `Wn(index, line)`, never `Wd` (Tamil words take suffixes).

## Approval: audio and transcript (SKILL.md section 2)
The transcript shows each Tanglish line exactly as it was sent to the voice. Add an English gloss only if the user asks.

## Cover, title, description, tags (Tamil)
Cover title in Tamil script, but everyday English words the user writes in English letters stay English ("Bike எப்படி
ஓடுது?"; the user asked for Bike in English). Title, description and tags in Tanglish Tamil script + a few English
search words; the badge shows the What's In logo + "What's In" + தமிழ் (the What's In - Tamil channel).
