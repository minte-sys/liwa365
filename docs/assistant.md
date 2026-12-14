# "Ask Liwa" helper and read-aloud (v0.5.1, languages added in v0.6.0)

File: `js/assist.js` (one optional script; the app works the same without it).

## What it is
- **A rule-based helper, not AI.** It matches keywords in English, Arabic and Hindi (for example رطب, عسل, أبوظبي, حجزي, शहद, अबू धाबी, मेरा आरक्षण) and answers in Arabic (default), English or Hindi (see [languages.md](languages.md)) from:
  - the app's live public data: runs, their % of the estimated target, reservation counts, products and prices, producer profiles;
  - this phone's own reservations (from My Box);
  - fixed explanations of how Liwa365 works.
- It **never shows costs, margins, courier quotes or price expectations**, even in demo mode. A question about trip costs gets "private to the producers".
- If it does not know, it says so and suggests questions. It never invents runs, dates or prices.
- It makes **no network calls**. Each answer says where it came from ("From this app's live pilot data, right now", "How Liwa365 works").
- Buttons in answers navigate (open a run, My Box, the harvest, a profile, "What should Liwa bring?").

## Audio
- **Listen** buttons on the run page, producer stories, the harvest stages, the seal screen and every helper answer use the phone's built-in speech engine (Web Speech API). Tap again to stop.
- Arabic and Hindi text is read only if the phone has a voice for that language; otherwise it says so in the visitor's language. With Arabic or Hindi chosen, the run, harvest and seal Listen buttons read our Arabic or Hindi wording; producer stories are read as written.
- **Voice typing** (microphone in the helper) appears only where the browser supports it, and only after the visitor agrees to a notice: in Chrome the recording is sent to Google to be turned into text. Liwa365 stores nothing.

## Switching it off (for the 15 Dec test or any time)
| How | Effect |
|---|---|
| Add `?assistant=off` to the link | No helper button; Listen buttons still work |
| Add `?audio=off` | No Listen buttons |
| Add `?assistant=off&audio=off` | Both off |
| In `config.js`, add `window.LIWA_FEATURES = { assistant: false, audio: false, voiceInput: false };` | Off for everyone |
| Delete the `<script src="js/assist-i18n.js">` and `<script src="js/assist.js">` lines in `index.html` | Removed completely; tested: reservations still work and no dead buttons show |

## Tested (13 Dec 2026, `node tests/assist-acceptance.mjs`, 17 tests)
Dialog, Escape, suggestions; city answers match the journey's % and count; action buttons navigate; city without a run offers a wish, not an invented run; reservation status from this phone with its reference; reference lookup; no cost leak for nine probing questions; catalogue prices and "estimated … confirmed at harvest"; Arabic keywords; unknown questions; Listen on run, story and answer (speech engine mocked: headless Chrome has no voices); voice-typing consent before start (recogniser mocked); off switches; app with the script blocked; small screens and tap targets; hidden in the producer console; no JavaScript errors.

Not tested: real phone voices (quality and Arabic availability vary by phone), real speech recognition, screen readers.

## v0.6.0 (14 Dec 2026)
Arabic and Hindi answers, the عربي / EN / हिंदी switch and per-language voices: see [languages.md](languages.md) and `tests/lang-acceptance.mjs` (17 tests). `tests/assist-acceptance.mjs` still passes (17); its Arabic test now expects Arabic answers.


## Voices (v0.7.3)
Read-aloud uses the browser's own speech voices only. `pickVoice(lang)` in `js/assist.js` ranks the device's voices for the language: names with Natural / Neural / Online / Premium / Enhanced / Siri / WaveNet +60, Google +40, region bonus (ar-AE 30, ar-SA 26, other Gulf 22, ar-JO 10, ar-EG 8; hi-IN 20), eSpeak/compact −30. A choice in Ask Liwa → "Reading voice" is saved as `liwa365_voice_<lang>`. Rates: Arabic 0.92, Hindi 0.95, English 1.
How native it sounds depends on the phone: Android with Google's speech services and iPhones with an enhanced Arabic/Hindi voice installed sound best; Windows Edge offers Microsoft Natural voices online. Tested only with stand-in voice lists, not by ear.

### iPhone (v0.7.4)
Apple novelty voices and Eloquence voices (`voiceURI` contains `eloquence`) are excluded. Premium +80, Enhanced +70, standard platform voices +15. Better iPhone voices: Settings → Accessibility → Spoken Content → Voices → language → download Enhanced/Premium, then reopen the browser. Apple developer forums report that since iOS 18 some downloaded voices are not exposed to Safari's Web Speech API; in that case the standard voice is used.
