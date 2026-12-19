# Testing and evaluation

Every result below was produced by actually running the command (sections 1–3 on 10 Dec 2026, re-run on 13 Dec 2026 after the redesign with identical results; section 3b added 13 Dec). Raw output is reproducible with the commands shown. Nothing here was tested with real producers, real visitors, real phones or a real Supabase project.

**Environment:** Linux container · Node.js v22.23.5 · Google Chrome for Testing 158.0.8127.88 (headless, desktop viewport) · PostgreSQL 16.15.

| Suite | Command | Passed | Failed | Skipped / not run |
|---|---|---|---|---|
| Finance and lifecycle unit tests | `node --test tests/finance.test.js` | 23 | 0 | 0 |
| Browser acceptance tests | `python3 -m http.server 8766` then `node tests/browser-acceptance.mjs` | 29 | 0 | 1 not run |
| Visitor journey, box and harvest rules (13 Dec) | `node --test tests/journey.test.js` | 14 | 0 | 0 |
| Redesign browser tests (13 Dec) | `node tests/redesign-acceptance.mjs` (starts its own server on port 8767) | 27 | 0 | 0 |
| Database security and money rules | `psql -d <test db> -f supabase/schema.sql -f supabase/test-schema.sql` (local PostgreSQL with hand-made `anon` and `authenticated` roles) | 50 | 0 | 0 |

**Blockers:** the two-browser shared-database test needs a Supabase project that only the owner can create, so it was not run. The browser tests also include one test against a **mocked** Supabase API (network faked inside the browser); that proves the adapter logic, not a live service.

## 1. Unit tests (23)
- acceptance: one order = revenue 180, contribution 73, expected 65.70 (cancelled before preparation)
- acceptance: fixed 376, target 413.60; 6 orders = 394.20 not reached; 7 orders = 459.90 reached; minimum 7
- no-show after preparation (conservative): costs of uncollected orders are still paid
- revenue is not treated as profit
- cancelled orders do not count; cancellation lowers demand
- negative contribution margin is handled (no division, no viability)
- zero orders: estimate from average product, clearly labelled
- producer already travelling: only the detour is costed
- courier comparison uses orders expected to be collected, not all reservations
- missing courier quote never claims pooled delivery is cheaper
- invalid financial inputs are rejected and validation never throws
- empty carts, invalid quantities and oversized reservations are rejected
- lifecycle: an unviable run cannot be sent for reconfirmation or approved
- lifecycle: producer must confirm stock; demo can never schedule
- REGRESSION: an approved run cannot be scheduled once reconfirmed orders no longer cover break-even
- REGRESSION: cancellations or cost changes send a run back to review
- only reconfirmed orders count for final approval
- packing list separates demand (submitted) from quantities to prepare (reconfirmed)
- producer shares are shown before trip cost, per producer
- harvest plan: interest vs planning estimate; withdrawn pledges ignored
- REGRESSION: harvest handling cost applies only to converted orders
- calendar entry is TENTATIVE unless scheduled
- CSV export guards against spreadsheet formula injection

## 2. Browser acceptance tests (30 listed)
| Test | Result |
|---|---|
| Loads in DEMO mode with a visible demo banner and no console errors | PASS |
| No name or phone number is requested anywhere | PASS |
| Runs say "not a confirmed delivery" while collecting | PASS |
| Empty cart cannot be reserved | PASS |
| Break-even figures match the hand calculation for the demo Abu Dhabi run | PASS |
| Reservation is submitted with a code and "not yet confirmed" status | PASS |
| Double-tapping submit does not create duplicates | PASS |
| A second reservation on the same run from the same phone is blocked | PASS |
| REGRESSION: lost network response — retry reuses the same ID and token, no duplicate, ownership kept | PASS |
| Switching mode while a run is open closes it cleanly | PASS |
| Same reservation ID sent twice is stored once (idempotent) | PASS |
| Invalid financial inputs are rejected and not saved | PASS |
| Financially unviable run cannot be sent for reconfirmation | PASS |
| Viable run still needs the producer to confirm stock | PASS |
| Approval needs reconfirmed orders to reach break-even | PASS |
| Customer can reconfirm their own reservation | PASS |
| Customer cancellation updates demand | PASS |
| Packing list shows submitted demand and reconfirmed quantities to prepare separately | PASS |
| Demo data can never schedule a delivery | PASS |
| Harvest planning separates interest, estimate, reconfirmed orders, approved runs and completed runs | PASS |
| Viability shows both no-show scenarios, safety margin and per-producer note | PASS |
| Missing courier quote is shown as "no comparison", never as cheaper | PASS |
| REGRESSION (pilot): approved run that loses reconfirmed orders returns to review and cannot be scheduled | PASS |
| Harvest interest: same product and city twice from one phone is blocked; withdraw works | PASS |
| Pilot data is separate from demo data | PASS |
| Pilot setup: add producer, product, run, then reserve; demo unaffected | PASS |
| Reset demo data restores the fixed demo dataset | PASS |
| Shared-mode adapter against a MOCKED Supabase API: public load has no costs; PIN unlock merges them; wrong PIN refused  — network mocked in the browser; not a real Supabase project | PASS |
| Shared demand across two browsers (Supabase)  — Needs a Supabase project that only the owner can create; SQL security tested on local PostgreSQL instead (supabase/test-schema.sql) | NOT RUN |
| No uncaught JavaScript errors during the run | PASS |

## 3. Database checks (50)
These run the real `supabase/schema.sql` on local PostgreSQL 16, acting as the `anon` role a website visitor would have. They are **not** a Supabase deployment test.

- PASS: create reservation
- PASS: retry with same id and same token recovers ownership (no duplicate)
- PASS: same id with a different token is rejected
- PASS: only one reservation stored
- PASS: product price readable
- PASS: production cost NOT readable
- PASS: packaging cost NOT readable
- PASS: run city readable
- PASS: run trip costs NOT readable
- PASS: reservation items NOT readable
- PASS: token hash NOT readable
- PASS: organiser table NOT readable
- PASS: internal viability function NOT callable
- PASS: PIN setter NOT callable
- PASS: empty cart rejected
- PASS: zero quantity rejected
- PASS: unknown product rejected
- PASS: summer product not orderable now
- PASS: more than 30 items rejected
- PASS: failed reservations left nothing behind
- PASS: direct insert blocked
- PASS: direct run update blocked
- PASS: wrong PIN denied
- PASS: stage skipping rejected
- PASS: organiser data denied with wrong PIN
- PASS: organiser data returns costs with right PIN
- PASS: 6 orders: not at break-even (394.20 < 413.60)
- PASS: producer_review allowed with reservations
- PASS: reconfirmation refused below break-even
- PASS: 8 orders: break-even reached
- PASS: reconfirmation refused without producer stock confirmation
- PASS: reconfirmation allowed with stock confirmation
- PASS: no new reservations during reconfirmation
- PASS: wrong token cannot reconfirm
- PASS: approval refused with 7 reconfirmed (7 x 55 = 385 < 413.60)
- PASS: approval allowed with 8 reconfirmed (440 >= 413.60)
- PASS: scheduling refused until fulfilment is arranged
- PASS: scheduling allowed when viable and arranged
- PASS: customer cancels with own token
- PASS: scheduled run no longer viable returns to reconfirmation automatically
- PASS: wrong token cannot cancel
- PASS: REGRESSION: unviable approved run cannot be scheduled
- PASS: cost increase sends run back to producer review
- PASS: production cost increase sends run back to producer review
- PASS: pledge created (summer product)
- PASS: pledge retry recovers without duplicate
- PASS: pledge for a "now" product rejected
- PASS: pledge withdrawn only with own token
- PASS: after 5 wrong PINs even the right PIN is locked out
- PASS: weak PIN rejected by set_organiser_pin


## 3b. Redesign tests (13 Dec 2026)
Run on 13 Dec 2026: Node 22.23.5, Chrome for Testing 158 headless, PostgreSQL 16 (SQL suite re-run: 50 passed). The 23 finance tests and the 29 original browser tests were re-run **unchanged** against the redesigned interface and all passed, so the redesign kept every original behaviour they cover.

**Unit (tests/journey.test.js, 14 passed):** journey % equals `LF.analyseRun` progress (rounded down); 6 orders = 95 % is "approaching"; 100 % stops the van at the gate, city unlit, no confirmed delivery; only lifecycle stages move past the gate and only scheduling lights the city; a late-stage run that is no longer viable is drawn before the gate; cancelled and completed states; shared-database public progress is enough to draw the journey; distinct producers by producer ID; box total equals `LF.orderFigures` sales; 30-item cap shared with validation; product illustration choice; harvest calendar by month; reference lookup; share text has progress and status but no costs.

**Browser (tests/redesign-acceptance.mjs, 27 passed):** Discover headline and tagline, no console errors; nav is Discover · Runs · Harvest · My Box with producer access in the header; every card's % equals the finance engine; the van is drawn exactly on the measured road; visitor screens contain no costs, margins or targets; box quantities, total and distinct-producer count, including removal; box total = engine; 31 items refused; receipt contents and the journey advancing after a reservation; 100 % shows "awaiting producer review" and "Not a confirmed delivery"; producer panel % = visitor %; closed runs disable adding; My Box asks for reconfirmation only in that stage; reference lookup; WhatsApp invite text and the `#run=` deep link; harvest stage for December and July, preview; pledge non-binding, listed with reference, withdrawable; pilot mode shows empty states and no demo data; reduced motion places the van at once; fonts self-hosted and no request leaves the site; every visitor button has an accessible name and is at least 40 px; no horizontal overflow at 320, 375, 390, 768 and 1280 px on Discover, run detail, Harvest, My Box and Producer; no uncaught errors.

**Contrast (computed with the WCAG formula, 13 Dec):** body text 12.84:1, secondary 6.18:1, kicker 5.67:1, white on palm 9.47:1, status pills 5.9–8.9:1. Date brown #A66B3D (3.96:1) and gold are used only for decoration.

**Accessibility, honestly scoped:** checked automatically as above, plus keyboard focus outlines on every control and `aria-label` on the routes, box and icon-only buttons. Not checked: a real screen reader (VoiceOver/TalkBack), real phones in sunlight, Arabic text, 200 % zoom. It is not claimed to be WCAG 2.2 AA compliant.

Screenshots of the tested screens: `docs/screenshots/` (390 px phone, 320 px, 768 px, 1280 px).

## 4. Not tested yet
- A live Supabase project with two real phones (shared demand, refresh between devices).
- Real phones and small screens (only headless desktop Chrome so far).
- Load, abuse or rate limits (none exist).
- Real producers' cost numbers and real visitors.
- Accessibility with a screen reader.

## 5. Evaluation plan (by 15 Dec, then 19 Dec; not yet done)
**Question:** Will festival visitors reserve for a pooled city run, and does a producer find the break-even view useful enough to make a go/no-go decision?

- **Producers (at least 1, target 2):** enter their own prices and costs in the cost form, with permission. Ask: "Are these the right costs? Would you run this trip at this number of orders?" Record the decision and any wrong assumption.
- **Visitors (at least 2, target 10):** show a run page on their own phone; count how many reserve or register harvest interest without help; time taken; points of confusion.
- **Metrics:** reservations and pledges per city, reconfirmation rate, producer go/no-go and reason, difference between estimated and actual costs if a run happens.
- Everything logged anonymously in `docs/evidence-log.csv`. No names or phone numbers.

## 3c. v0.5 tests (run 13 Dec 2026)
| Suite | Command | Result |
|---|---|---|
| Unit: finance, journey, rescue/fair share/demand/intelligence | `node --test tests/finance.test.js tests/journey.test.js tests/rescue.test.js` | 52 passed, 0 failed |
| Browser: original | `node tests/browser-acceptance.mjs` | 29 passed, 0 failed, 1 not run (real Supabase) |
| Browser: redesign | `node tests/redesign-acceptance.mjs` | 27 passed, 0 failed (2 tests updated on purpose: one token per product with ×N; references need 8 characters) |
| Browser: v0.5 | `node tests/v05-acceptance.mjs` | 32 passed, 0 failed |
| SQL | `psql -f supabase/schema.sql`, `seed-pilot.example.sql`, `test-schema.sql` on PostgreSQL 16 | 85 passed, 0 failed; v0.4 → v0.5 upgrade ran without errors |

What the v0.5 browser suite checks: five console tabs and keyboard switching; Overview answers the three questions; every recommendation has reasons; rescue figures equal the engine (376 / 80 / 210 in the fictional demo); switching updates finance and the visitor journey; a late switch resets reconfirmations and returns to review (two taps); unentered options cannot be selected, also through the adapter; removing the selected journey falls back to a dedicated trip; Fair Share reconciles for every method and flags negatives; manual split must total 100 %; wishes need a category, are not reservations, never duplicate on retry, hide price hints from visitors, drop out when withdrawn; proposed runs are labelled; seal appears only after saving, with the real reference; failure shows no seal and a safe-retry message; target milestone explains approval is still needed and does not change the status; reduced motion; sticky summary counts; journey explanation and copy link; progress-drop note; harvest price wording and message clearing; QR deep link and save producer; QR image decodes to the profile URL; Oasis palms and empty pilot; onboarding progress, inline error and resume; visitor views show no costs; no overflow at 320/390/768/1280 px; tap targets ≥ 40 px; no JavaScript errors.

Not tested: real phones, screen readers, a real Supabase project, printing on paper, real users.

## 3d. v0.5.1 helper and audio (13 Dec 2026)
`node tests/assist-acceptance.mjs` → 17 passed, 0 failed. Details in `docs/assistant.md`.

## 3e. v0.6.0 languages (14 Dec 2026)
`node tests/lang-acceptance.mjs` → 17 passed, 0 failed. The other browser suites now select English first (`?lang=en` or the saved choice) because they check English wording. Details in `docs/languages.md`.

## 3f. v0.7.0 P0: stall QR to reservation (14 Dec 2026)
- `node tests/p0-acceptance.mjs` → 16 passed, 0 failed (demo data, fresh storage per scan, English and Arabic).
- `node tests/p0-two-device.mjs` → 9 passed, 0 failed. It needs local PostgreSQL 16 (`PGHOST`, `PGPORT`, `PGUSER`; defaults `/tmp/pg`, 5544, postgres). It creates a throwaway database from `supabase/schema.sql` and the example seed, sets a random throwaway PIN, and serves the app with a test `config.js` that points at `tests/pg-rest-shim.mjs`. Two separate browser profiles act as two phones. This checks the app's shared-mode code against the real SQL functions and privileges; it is **not** a test of the live Supabase project, its network or real phones.
- `supabase/test-schema.sql` re-run 14 Dec on a fresh database → 85 passed, 0 failed (no SQL changed in v0.7).


## 3g. v0.7.1 UI review fixes (14 Dec 2026, evening)
All run from the unzipped delivery copy on 14 Dec:
- Unit: 52 passed (finance 23, journey 14, rescue 15).
- Browser: original 29 (+1 not run: real Supabase), redesign 27, v0.5 32, assist 17, languages 17, P0 22, P0 two-device 9 → 153 passed, 0 failed.
- SQL `supabase/test-schema.sql` on a fresh PostgreSQL 16 database → 85 passed, 0 failed (no SQL changed).
- New P0 UI checks: sticky bar visible on arrival and hidden once the real button shows; it never reserves; Ask Liwa hidden on the product page only; Cancel confirm with "Keep it"; pack size from the name; no Retry advice for a closed run; Arabic isolates around English names and amounts; reference placeholder direction; header buttons ≥ 44 px at 320 and 390 px with no sideways scroll.
- Not tested: real phones, iOS Safari, screen readers, the live Supabase project, real users. Arabic/Hindi not native-speaker checked.

## 3h. v0.7.2 no-translate fix (15 Dec 2026)
Run from the unzipped delivery copy: see the results reported in the delivery message (same suites as 3g; P0 now 24). Browser auto-translate itself cannot be tested headless; the check confirms the page carries `translate="no"`, the `notranslate` class and the `google` meta tag.

## 3i. v0.7.3 voices (15 Dec 2026)
`tests/lang-acceptance.mjs` now 18 (voice ranking, slower Arabic rate, picker saved per language) using stand-in voice lists. Real voices not judged by ear.

## 3j. v0.8.0 keep, pickup card, trip maker, voice (17 Dec 2026)
Run from the working copy on 17 Dec (Node 22, headless Chrome, PostgreSQL 16):
- Unit: `node --test tests/finance.test.js tests/journey.test.js tests/rescue.test.js tests/v08.test.js` → 61 passed, 0 failed (new: trip maker agrees with Smart Rescue and never changes orders; cheapest item from another maker; hidden when it does not apply; private-link round trip and broken links; in-app browser detection; pickup card states).
- Browser: original 29 (+1 not run: real Supabase), redesign 27, v0.5 32, assist 17, languages 19, P0 24, v0.8 18, P0 two-device 10 → 176 passed, 0 failed.
- `tests/v08-acceptance.mjs` (18): reconfirm wording before and after reserving; Copy your reference copies the exact code; the private link carries mode, language, ID, key and items; opening it in "another browser" adds it to My Box with Cancel and clears the address bar; Cancel from there works; Find my reservation by reference (view only) and by private link (full control); broken and unknown links refused; Telegram user agent shows the notice; pickup card through every stage; trip maker numbers, Add keeps the same reference, hidden on Abu Dhabi / after the target / No thanks / in Pilot; trip maker on the run-page receipt; Arabic for the new screens; no sideways scroll at 320 px; slower voice, Slower option, sentence-by-sentence reading.
- `tests/p0-two-device.mjs` new check: phone A in a Telegram user agent reserves on the Pilot database and copies the private link; phone B (a separate browser profile) opens it, sees it in My Box and cancels it; the database row is cancelled. This proves the secret key in the link passes the real SQL check.
- No SQL changed in v0.8, so `supabase/test-schema.sql` was not re-run.
- Not tested: real phones inside Telegram, Instagram or WhatsApp; the live Supabase project; voices by ear; native-speaker Arabic.

## 3k. v0.8.1 deadline, reminder, photo-first (17 Dec 2026)
- Unit (finance, journey, rescue, v0.8) → 64 passed, 0 failed. New: deadline date and UAE-day countdown including the 23:59 boundary; a run's own `ordersClose` wins; no countdown after collecting; rutab reminder date (next 1 July), calendar alarm, WhatsApp note.
- Browser: original 29 (+1 not run), redesign 27, v0.5 32, assist 17, languages 19, P0 24, v0.8 22, P0 two-device 10 → 180 passed, 0 failed. New v0.8 checks: countdown on cards, run page and product page (27 days, today, passed, never blocks); picture first with honest caption, maker photo used when present, non-https photo refused; reminder downloads a calendar file and opens a WhatsApp note without creating data, also after registering interest; Arabic.
- No SQL changed.


## 3l. v1.0.0 homepage, Trip Receipt, Arabic demo, pro polish (17 Dec 2026)
- Unit (finance, journey, rescue, v0.8) → 64 passed, 0 failed (no money rule changed).
- Browser: original 29 (+1 not run, needs the real Supabase project), redesign 27, v0.5 32, assist 17, languages 19, P0 24, v0.8 22, **v1.0 14 (new, `tests/v10-acceptance.mjs`)**, P0 two-device 12 → **196 passed, 0 failed**.
- SQL `supabase/test-schema.sql` on a fresh PostgreSQL 16 database (schema + example seed) → 85 passed, 0 failed (no SQL changed).
- New v1.0 checks: new headline with the city choices right under it; summer button says "Register interest" / "سجّل اهتمامك برطب الصيف"; no English words left in the Arabic demo on Discover, runs, run page, product, profile, harvest, wishes, receipt and My Box (brand names such as Safari and Chrome allowed); Arabic names for the fictional demo only, pilot names untouched; Trip Receipt in Arabic at 320 px with no sideways scrolling; "Keep my dates only" the same size as Add; privacy page in both languages and from `#privacy`; the Arabic first paint is never left hidden; manifest, icons, share-preview tags and a 1200×630 picture; service worker on localhost: the app opens with no signal and My Box is still there; the service worker only handles this site's own GET requests; A6 card (A6 page, Arabic + English, QR for that product, DEMO label); demo numbers labelled and equal to the data.
- Two-device additions: organiser numbers equal the database counts (reservations, cancelled, QR scans) and the reservations CSV has one line per reservation and no name or phone column; offline, a phone keeps the last loaded runs with a dated notice and no cost data.
- Older tests changed on purpose: the headline and tagline checks (redesign, languages), the Arabic product name and amount (P0: now "عسل السدر، 250 غرام" and "90 درهم"; a Latin name is still checked for isolation), and the trip-maker checks (v0.8: the side-by-side Trip Receipt replaces "Now / With it / Your total now"; "Keep my dates only" replaces "No thanks").
- Lighthouse (mobile, local copy served with gzip like GitHub Pages): Arabic home 95, English home 96, product page 95 performance; accessibility, best practices and SEO 100 on all three. Measured locally, not on the live site.
- No sideways scrolling at 320, 375, 768, 1024 and 1440 px in Arabic and English on every visitor screen, the privacy page and the producer tabs.
- Not tested here: the GitHub Actions workflow itself (it runs the first time the files are uploaded to GitHub), installing to a real phone's home screen, printing the A6 card on a real printer.

## 3m. v1.0.1 CI config, cache-busting, headline direction (18 Dec 2026)
- Cause of the first GitHub run's 6 failures, reproduced here: with the repository's live `config.js` (a Supabase address) the original browser suite runs in shared-pilot mode → 24 passed, 5 failed (6 on GitHub, where the live database was reachable). With the blank `config.js` the workflow now writes → 29 passed.
- All suites with the blank config, as the workflow runs them: unit 64; browser 29 (+1 not run), 27, 32, 17, 19, 24, 22, v1.0 15, two-device 12 → 197 passed, 0 failed.
- New checks: every `js/`, `css/` and `data/` reference in `index.html` carries the same `?v=` version; the hero headline uses `unicode-bidi: plaintext`.

## 3n. v1.0.2 Arabic everywhere, Stay connected, README (19 Dec 2026)
Run on 19 Dec 2026 (early morning, UAE) with the blank `config.js`, exactly as the GitHub workflow runs them (Node 22, headless Chrome, PostgreSQL 16):
- Unit: `node --test tests/*.test.js` → 70 passed, 0 failed (64 before + 6 new in `tests/v102.test.js`: next step per run stage, pickup only with real date/time/place, valid .ics in UTC from UAE time, no token or private link in the files, Arabic text and escaping).
- SQL: `supabase/test-schema.sql` on local PostgreSQL 16 → 85 passed, 0 failed (no database change).
- Browser: original 29 (+1 not run: needs the real Supabase project), redesign 27, v0.5 32, assist 17, languages 19, P0 24, v0.8 22, v1.0 15, **new `tests/v11-l10n-acceptance.mjs` 15**, two-device 12 → 212 passed, 0 failed, 1 not run.
- What the new browser suite checks: Arabic sweep of every visitor screen and every producer tab in all seven run stages (each stage verified to really hold), Demo and Pilot setup; right-to-left and no sideways scroll at 390 px; Arabic → English → Arabic keeps screen, city, open run and My Box; English still English; receipt and product page offer only "Remind me to check this run" (tentative .ics at 18:00 UAE on the closing day, no pickup place); My Box next step follows check → reconfirm → pickup and disappears when completed; pickup .ics confirmed, 18:00 UAE = 14:00 UTC, with place and items; Arabic next steps, buttons and Arabic pickup file.
- NOT VERIFIED in this round: Lighthouse (last measured on v1.0.1: performance 95–96, others 100), real phones, opening the .ics files in the iPhone and Android calendar apps, a native Arabic speaker's review.

## 3o. v1.1 visual upgrade (19 Dec 2026)
- New `tests/v12-visual-acceptance.mjs` (15 tests): product art and the "not a photo" caption, unique SVG ids, Liwa Box tokens after fast taps, non-blocking fly-in, sealing parts and the line "Nothing has been packed, paid for or sent", reduced motion, golden-hour hero, van on the measured road (position, direction, wheel turn = distance / radius), gate closed at 100% with "Awaiting producer review", Trip Receipt merge picture, skylines, Living Postcard privacy (no code, token, id or link) and PNG save, Arabic words inside the drawings, no sideways scroll at 320 and 1440 px in Arabic and English.
- Not tested automatically: whether the art looks good. That was checked by rendering screenshots and looking at them (phone 320/390 px and desktop 1440 px, Arabic and English). Not checked on a real iPhone or Android phone.

## 3p. v1.2.0 innovation features (19 Dec 2026)
Full run from a frozen copy, one suite at a time (headless Chrome, Node 22, local PostgreSQL 16):

| Suite | Result |
|---|---|
| Unit `node --test tests/*.test.js` | 86 pass, 0 fail (new `tests/v12.test.js`: 16) |
| SQL `supabase/test-schema.sql` | 92 pass, 0 fail (7 new v1.2 checks). Also: v1.1.1 `schema.sql` + `migration-v1.2-invisible-passenger.sql` run twice, then all 92 checks pass |
| browser-acceptance | 29 pass, 1 not run (needs the real Supabase project) |
| redesign-acceptance | 27 pass |
| v05-acceptance | 32 pass |
| assist-acceptance | 17 pass |
| lang-acceptance | 19 pass |
| p0-acceptance | 24 pass |
| v08-acceptance | 22 pass |
| v10-acceptance | 15 pass |
| v11-l10n-acceptance (Arabic sweep, every run state) | 16 pass |
| v12-visual-acceptance | 15 pass |
| **v13-innovation-acceptance (new)** | **21 pass** |
| p0-two-device (real schema on local PostgreSQL) | 12 pass |

Browser total: 249 pass, 1 not run, 0 fail.

v13 covers:
- **The Missing Piece:** every option re-checked by the engine; cheapest first; added only on tap; Preview and Keep change nothing; no margin words; Keep is the same size as Add; hidden at the target, when closed and in the shared pilot without the PIN; on the receipt it adds to the same reservation.
- **Invisible Passenger:** matches the engine (incremental cost); blocked when overbooked; a visitor sees one neutral line only; withdrawing re-checks the run.
- **Time Capsule:** own storage key, never in the shared data; `.ics` on 1 July 09:00 UAE with no note, token or reference; delete takes two taps; Demo and Pilot are separate; reduced motion.
- **With / without my box:** includes the honest "already at target" case.
- **What if?:** matches `LF.simulate`; saved data unchanged; Reset.
- **Arabic:** no English left on all of the above.
- **Widths:** no sideways scroll at 320/375/390/430/768/1440 px in both languages.

The first full run found three Arabic gaps that the sweep reported: the brand written in Latin letters inside Arabic sentences, the new demo journey note, and a negative "AED -62 less than a dedicated trip" when the journey costs more. All three were fixed before this run.

Not tested: real phones, real calendar apps opening the `.ics`, native-speaker Arabic, real users of the v1.2 features.

## 3q. v1.3.0 final release (19 Dec 2026)

Run on a frozen copy of the final files, one suite at a time: 86 unit; 92 SQL; browser 265 pass, 0 fail, 1 not run (needs the real Supabase project): browser-acceptance 29 (+1 not run), redesign 27, v05 32, assist 17, lang 19, p0 24, v08 22, v10 15, v11 Arabic sweep 16, v12 visual 15, v13 innovation 21, **v14 release 16 (new)**, two-device 12.

`tests/v14-release-acceptance.mjs` covers the new home page order and honest wording, the "From Liwa, with love" grid against the data (and that choosing a city updates it: a bug this test found), "Two families. One journey." only when a second family really helps, the producer "This journey at a glance" figures against the finance engine, My Box "More options", the Demo-only tour (6 steps, one reservation only after "Reserve for me", two-tap restart back to the original data, never in Pilot, reduced motion), Arabic with no English left in all of it, language switch keeping the tour step, and no sideways scroll at 320–1440 px in both languages.

Not verified: real phones, a native Arabic read of the new lines, the live site after upload, the live Supabase pilot.

## 3r. v1.3.1 tour stability fix (19 Dec 2026)

Same suites as 3q on a frozen copy of the final files; v14 grows from 16 to 22 tests: browser 271 pass, 0 fail, 1 not run (needs the real Supabase project); 86 unit; 92 SQL. The six new v14 tests reproduce the reviewer's case (tour opened with an existing Dubai reservation and the trip at 100%), a trip at 100% from other visitors, the two-tap restart back to the original demo, a failed and a successful step-2 reservation polled without fixed waits, Previous back to step 2 without a second reservation, a repeated tour, and that the tour never opens in Pilot.
