# English videos (the "How is this" channel)

## Voice
**The channel's English voice is Sarvam AI "Ratan"**: `"lang": "en"`, `"tts": "sarvam"`, `"voice": "ratan_hi_documentary"`,
`"sarvam_model": "bulbul:v4-flash"`, `"speed": 1.0` (the user picked it). Sarvam lists the Ratan personas under Hindi,
but the request's language code comes from `lang` (en-IN) and he reads English clearly with a light Indian accent.
Other styles: `ratan_hi_social`, `ratan_hi_latenight_warm`, `ratan_hi_sports`; on bulbul:v3 the short name `ratan`.
- Paid from the same key as Aparna; same price (~₹3.7 for the 32-line, ~156 s bike script). `voice.py --cost` first,
  tell the user the figure, wait for a yes (unless they approved spending on this script).
- After `voice.py`: **`words.py <proj>`** (Whisper small.en on the CPU: exact word times; the subtitles need them), then
  **`check_voice.py <proj>`** (Whisper transcribes each line and flags any that doesn't match the script). In the bike
  video line 24 "Suck in, squeeze, bang, blow out." came out rushed ("Suck in, School, Ang"); rewritten as "Suck in.
  Squeeze. Bang. Blow out." and re-voiced alone, it was clean. Tell the user about such a fix and its tiny cost.
- Free fallback: Kokoro `am_puck` (local, $0), then `words.py`.

## Writing natural English for this style
Plain spoken English a 12-year-old follows, short sentences, the same pattern as the Tamil:
"But [the visible problem]." → "So, [one new part and what it does]." → "This is the [name]."
- Commas where a speaker breathes; every line ends in `,` `.` `?` or `!`; never `-` or `...`.
- A short set-up line before each big moment + `beat` ("Now when the cracker blasts," · "When it sparks," · "Squeeze it,
  then blast,").
- Lists the voice must say clearly get full stops ("Suck in. Squeeze. Bang. Blow out.").
- Ending: "We started with a tiny cracker. And now, the bike is ready!" + "For more videos like this, subscribe to How is
  this!" (`cta.subscribe` = the index of "subscribe", here 5).

## On screen
- **Subtitles on** (English only): automatic from the words, see kit.md (script.json, Subtitles).
- Step pills in English sentence case ("Power wasted", "Who lights it?"), callouts in capitals (PISTON, SPARK PLUG).
- Every word drawn in the world in English: BOOM! / BOOM!! / PUFF! / pop... / AH! / POWER x10 / PETROL / AIR /
  1 SUCK · 2 SQUEEZE · 3 BANG · 4 BLOW; `"subscribeLabel": "SUBSCRIBE"`, `"subscribedLabel": "SUBSCRIBED"`.
- Brand: "How is this" without the தமிழ் pill (automatic for `lang: "en"`).

## The model: the bike video in English
Title "How does a bike run?" · the template's Tamil video translated line for line (same pills, beats and scenes; every
`w(n, i)` in shots.js re-pointed to the English word with the same meaning). Line 16 was later replaced by the user's own
clip (`use_voice.py --line 16`).

| # | line | pill | beat |
|---|---|---|---|
| 0 | This blast, is inside every bike! |  | 1.6 |
| 1 | See that? The hot gas, shoves hard in every direction. |  |  |
| 2 | But all that power, just goes to waste. | ✗ Power wasted |  |
| 3 | So, let's put the cracker inside a strong metal can, and close it. This is the cylinder. | ✓ Cylinder |  |
| 4 | But now when it blasts, the gas has nowhere to go. | ✗ Nowhere to go |  |
| 5 | So, we put a lid at the bottom, that can slide up and down. This is the piston. | ✓ Piston |  |
| 6 | Now when the cracker blasts, |  | 1.2 |
| 7 | the gas slams the piston down, really fast! |  |  |
| 8 | But the piston only moves up and down. How do we spin a wheel? | ✗ Only up and down |  |
| 9 | When you ride a cycle, your foot pushes down, but the pedal goes round, right? | ● Cycle pedal |  |
| 10 | Same trick. We hook the piston with a rod, to a bent shaft. This is the crankshaft. | ✓ Crankshaft |  |
| 11 | Now when the piston goes down, the shaft spins around. |  |  |
| 12 | But one cracker gives just one push. We can't keep throwing in crackers, can we? | ✗ Just one push |  |
| 13 | So instead of a cracker, we use a fine spray, of petrol mixed with air. | ✓ Petrol + air |  |
| 14 | To let it in, a small door on top. This is the intake valve. | ✓ Intake valve |  |
| 15 | But who lights it? We can't drop a matchstick inside! | ✗ Who lights it? |  |
| 16 | So, on top we put a spark plug. In a flash, it makes a tiny electric spark. | ✓ Spark plug |  |
| 17 | When it sparks, |  | 1.0 |
| 18 | it blasts, but the blast is really weak. | ✗ Weak blast |  |
| 19 | So, before lighting it, the piston comes up, and squeezes the spray tight. | ✓ Squeeze first |  |
| 20 | Squeeze it, then blast, |  | 1.2 |
| 21 | many times more power! |  |  |
| 22 | But the burnt smoke is stuck inside. There's no room for fresh spray. | ✗ Smoke stuck |  |
| 23 | So, one more door. The piston comes up, and pushes the smoke out through it. This is the exhaust valve. | ✓ Exhaust valve |  |
| 24 | Now it's four steps. Suck in. Squeeze. Bang. Blow out. | ● 4 steps |  |
| 25 | And this happens many times, every single second. |  | 1.5 |
| 26 | But with so many blasts, the engine gets really hot. | ✗ Too hot |  |
| 27 | So, on the outside, lots of thin metal fins. Air flows past, and cools it down. These are the cooling fins. | ✓ Cooling fins |  |
| 28 | Last problem. The engine is here, but the wheel is way back there. | ✗ Wheel too far |  |
| 29 | So, just like a cycle, we add a chain. | ✓ Chain | 1.6 |
| 30 | We started with a tiny cracker. And now, the bike is ready! | ✓ Bike ready! |  |
| 31 | For more videos like this, subscribe to How is this! |  |  |

Upload pack the user took: cover "HOW DOES A / BIKE RUN?" + "It starts with a firecracker!" on the big BOOM frame; title
"How Does a Bike Actually Run? 🏍️💥 It Starts With a Firecracker!"; a description (hook, the chain, "Suck in. Squeeze.
Bang. Blow out.", subscribe line, #shorts + 4 hashtags); ~20 comma-separated tags.
