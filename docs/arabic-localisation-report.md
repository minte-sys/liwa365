# Arabic localisation report (v1.0.2, 19 December 2026)

Liwa365 opens in Arabic (right-to-left) by default. English is one tap away ("English" button), and `?lang=en`
in a link opens English (for the English-speaking judges). This report says what was still English in Arabic
mode before v1.0.2, what changed, what stays in Latin letters on purpose, and what a native speaker still has to check.

## How the Arabic works (short)

- The app is written in English. `js/i18n-site.js` swaps visible English text and labels (`aria-label`,
  `placeholder`, `title`) for Arabic as they appear on screen. It never changes the data, the money maths or
  what is saved. Switching language changes nothing else: same screen, same city, same run, same My Box (tested).
- Lookups, in order: exact sentence → demo-only names (fictional makers, products, pickup points) →
  sentence templates with numbers and cities filled in (new in v1.0.2) → patterns → "AED n" becomes "n درهم".
- Latin runs inside Arabic (product names typed by a producer, "250 g", references) are wrapped in Unicode
  isolates so their order is not scrambled. `translate="no"` stops Chrome's own translation from undoing it.

## What was still English before v1.0.2 (found by sweeping every screen)

| Area | Examples found | Status |
|---|---|---|
| Producer console analysis sentences (Overview, Intelligence, Finance, Operations, Harvest tabs) | "A dedicated trip needs AED 610 but the 9 orders are expected to contribute AED 205…", "No entered option covers its target. Enter a confirmed journey or a courier quote…", mode comparison cards | Translated (about 60 sentence templates) |
| Pilot setup steps, form labels, validation and toasts | "1. Producer profile", "Vehicle cost per km (AED)", "Enter this option", "Run moved to: Scheduled", "Database read failed (401)" | Translated (about 140 phrases + patterns) |
| Late run stages (ready for approval, scheduled, completed) in the producer console and My Box | "3 of 6 orders reconfirmed. Expected contribution…", "Arrange driver, vehicle, cool storage and pickup point, then schedule.", "Open packing list", "Propose a run to Sharjah / Northern Emirates". Earlier sweeps never really reached these stages, because the app moves a run back when its orders no longer cover the trip; the new test sets up runs that do | Translated (27 more sentences) |
| Negative money in the producer console | "AED -405.4" | Now "‎-405.4 درهم" with the minus kept beside the number |
| Grammar of the English source | "target for a existing producer journey" | Fixed in English too ("an existing") |
| The on-screen note in the producer console | Said analysis sentences stay English | Updated: the whole console is Arabic |

Earlier rounds (v0.6–v1.0) already covered the visitor screens, statuses, the Trip Receipt, the privacy page
(its own Arabic block) and the fictional demo names.

## Automated check (new)

`tests/v11-l10n-acceptance.mjs` (runs in GitHub Actions) opens the app in Arabic on a phone-size screen and walks
every visitor screen and every producer tab, with every run state (collecting, producer review, reconfirmation,
approved, scheduled, completed, cancelled), in Demo and in Pilot setup mode. It fails on any visible English
word or English label that is not on the allowlist. It also checks right-to-left direction, no sideways scrolling,
that switching Arabic → English → Arabic keeps the visitor's place, and that English mode is still English.
The test also checks that each run really stays in the stage being checked. Result on 19 Dec: all localisation checks pass (15 of 15 tests in the file, including the Stay connected checks).

## Kept in Latin letters on purpose (allowlist)

Brand and service names: Liwa365, WhatsApp, Safari, Chrome, Supabase, GitHub, Google, Apple, iPhone, Android,
Telegram, Instagram. Technical short forms: QR, CSV, PDF, PIN, SMS, A6, SVG, MIT, .ics, README / docs file names.
Also not checked: web addresses, the 8-character booking references, the Ask Liwa helper (it has its own
Arabic/English/Hindi wording), and anything a producer types in the Pilot (their own product names).

## Not translated, by design

- Producer-entered text in the Pilot (names, product descriptions). Machine translation of someone's product
  could be wrong, so it is shown exactly as written.
- The new "check this run" and pickup calendar files are written in the language chosen when the button is pressed.
  Older share texts (WhatsApp messages, the rutab-season reminder) are still in English.
- The Ask Liwa helper is left out of the sweep: it has its own Arabic, English and Hindi wording and its own tests.

## Needs a native Arabic speaker (NOT VERIFIED)

All Arabic was written without a native-speaker review. Please check especially:
1. Number and noun agreement (1, 2, 3–10, 11+): for example "2 طلبات" should be "طلبان", "11 صناديق" should be "11 صندوقًا".
   The app uses one plural form for all numbers above 2.
2. Money and business words: "مساهمة" (contribution), "هامش الأمان" (safety margin), "التوصيل" (fulfilment),
   "نقطة التعادل" (break-even). Are these what a Liwa producer would say?
3. Tone: Modern Standard Arabic is used. Would Emirati visitors prefer a softer, more local wording on the homepage?
4. Dates and digits: Western digits (0–9) are used everywhere on purpose, to match prices and references.
5. The summer button "سجّل اهتمامك برطب الصيف" and the headline "تذوّقته في ليوا؟ استلمه في مدينتك."

## Right-to-left improvements in this round and the last one

- Hero art moves to the left on wide screens in Arabic; headline uses `unicode-bidi: plaintext`.
- Trip Receipt route lines are mirrored in Arabic.
- Negative amounts keep the minus sign next to the number.
- No horizontal scrolling at 320–1440 px wide in Arabic (checked in v1.0.1; the new sweep checks 390 px).
