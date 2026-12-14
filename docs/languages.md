# Languages: Arabic (default), English, Hindi (v0.6.0)

## What a visitor sees
- **The website opens in Arabic**, right to left, unless the visitor chose English before or the link says otherwise.
- **One tap on "English"** (top bar, next to Demo / Pilot) switches the whole visitor website to English. The button then reads "عربي" to switch back. The choice is saved on that phone (`localStorage` key `liwa365_lang`).
- **Links for judges and reviewers:** add `?lang=en`, for example `https://minte-sys.github.io/liwa365/?lang=en` or `https://minte-sys.github.io/liwa365/?lang=en#run=demo-auh`. `?lang=` wins over the saved choice; `?lang=ar` forces Arabic.
- **Ask Liwa** (the helper) has its own عربي / EN / हिंदी switch. A question written in Arabic letters is answered in Arabic and one in Hindi (Devanagari) letters is answered in Hindi. Questions in Latin letters are answered in English, unless Hindi is chosen. With Hindi chosen, the website screens show English (there is no Hindi website).
- **Read-aloud** uses an Arabic, Hindi or English voice to match the text. If the phone has no voice for that language, nothing is read and the visitor is told so in their language. **Voice typing** listens in the chosen language (ar-AE, hi-IN, en-GB).

## How it works (no machine translation at run time, no network)
| File | Role |
|---|---|
| `js/lang.js` | The language choice: `?lang=` > saved choice > Arabic. Sets `<html lang dir>` |
| `js/i18n-site.js` | Arabic for the website: a fixed list of our English sentences with their Arabic, plus patterns around live numbers, dates and city names. Applied to the screen after the app draws it, and undone when English is chosen. It never changes data, numbers or logic |
| `js/assist-i18n.js` | Fixed Arabic, English and Hindi sentences for Ask Liwa and read-aloud, around the same live numbers |
| `js/assist.js` | Ask Liwa: picks the language, voice and speech-recognition language |

The app itself (`js/app.js`) is still written in English, so a sentence missing from the list simply stays English: it cannot break the page.

## What stays English (said plainly)
- **Names as entered:** product names, producer names, stories, places and pickup points are shown exactly as the producer entered them. The fictional demo producers were entered in English.
- **Producer console:** tabs, headings, labels, buttons and statuses are in Arabic. The detailed analysis sentences (recommendation reasons, the full viability breakdown, Smart Rescue notes, Fair Share notes, harvest planning rows) and the pilot set-up form are still English. An Arabic note at the top of the console says so.
- Error messages that come from the shared database, and the downloaded files (packing list CSV, calendar file, WhatsApp message text).

## Quality caveat
The Arabic and Hindi were written with an AI assistant and checked only by automated tests (structure, numbers, privacy), **not by a native speaker**. Have an Arabic speaker read the main screens and a Hindi speaker read the helper before relying on them publicly.

## Switching it off
| How | Effect |
|---|---|
| Link with `?lang=en` | English for that visit (and saved) |
| In `config.js`: `window.LIWA_FEATURES = { languages: false }` | Everything English for everyone |
| Delete the `js/lang.js` and `js/i18n-site.js` script lines in `index.html` | Everything English; tested: the helper still works in English |

## Tested (`node tests/lang-acceptance.mjs`, 17 tests, 14 Dec 2026)
Arabic by default and right to left; one tap to English with the original English text restored and remembered; `?lang=en` beats a saved Arabic choice; Arabic pages at 320, 390 and 1280 px without sideways scrolling; run card % and reservation count in Arabic equal the money engine; a full reservation in Arabic (box, submit, Arabic receipt, saved once); switching language never changes data; helper switch and panel direction; the same question in three languages gives the same % and count; answer language follows the script; no costs in 21 probing questions across three languages, cost questions get the "private" answer; Arabic page has no private figures; Arabic and Hindi voices chosen (speech engine mocked), Arabic stage text read; no-voice message; voice typing in ar-AE / hi-IN / en-GB (recogniser mocked); producer tabs in Arabic with the English-analysis note, restored in English; `?assistant=off` with the Arabic site; site without `js/lang.js` is English; no JavaScript errors.

Not tested: real phone voices, real speech recognition, screen readers in Arabic, native-speaker review.

## Screenshots (390 px, demo data)
- `docs/screenshots/24-arabic-home.png` · Arabic home (default)
- `docs/screenshots/25-arabic-run.png` · Arabic run page with a box
- `docs/screenshots/26-arabic-helper.png` · Ask Liwa answering in Arabic
- `docs/screenshots/27-hindi-helper.png` · Ask Liwa in Hindi (website in English)
- `docs/screenshots/28-english-switch.png` · after one tap on "English"
