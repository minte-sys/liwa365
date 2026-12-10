# Testing and evaluation

Every result below was produced by actually running the command on 10 Dec 2026. Raw output is reproducible with the commands shown. Nothing here was tested with real producers, real visitors, real phones or a real Supabase project.

**Environment:** Linux container · Node.js v22.23.5 · Google Chrome for Testing 158.0.8127.88 (headless, desktop viewport) · PostgreSQL 16.15.

| Suite | Command | Passed | Failed | Skipped / not run |
|---|---|---|---|---|
| Finance and lifecycle unit tests | `node --test tests/finance.test.js` | 23 | 0 | 0 |
| Browser acceptance tests | `python3 -m http.server 8766` then `node tests/browser-acceptance.mjs` | 29 | 0 | 1 not run |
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
