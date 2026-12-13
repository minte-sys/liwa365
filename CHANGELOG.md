# Changelog

## 0.4.0 — 13 Dec 2026 (visitor experience redesign)
Same business rules, new experience. `js/finance.js`, `js/data.js`, `supabase/` and `data/demo.js` are unchanged.
### Added
- **Unlock the Liwa Journey.** Each run is an illustrated road from the Liwa oasis to the city. The van's position is the run's expected contribution ÷ break-even target from `LF.analyseRun` (or the shared database's public progress). At 100 % it stops at a locked gate: producer review, customer reconfirmation and scheduling move it on, and the city lights up only when scheduled. Honest states: collecting interest, approaching financial viability (75 %+), estimated target reached, awaiting producer review, awaiting customer reconfirmation, approved, scheduled, completed, cancelled. Invite via WhatsApp or the system share sheet, with a `#run=` link that opens that run.
- **Build your Liwa Box.** An illustrated box fills as you add products; live item count, **distinct producer count (by producer ID)**, estimate total (same `LF.orderFigures` as the producer side); products grouped by producer; steppers disabled when a run is closed.
- **From Palm to Home.** A palm illustrated through five seasons, a calendar-based "Now" marker (clearly labelled as general, not a farm report), tap-to-preview stages, and "Your harvest journeys" listing this phone's pledges with references.
- **Community participation receipt** after reserving: code, items, distinct producers, potential purchase value (stated as not income until completed), the run's new progress, WhatsApp share, invite, tentative calendar.
- **Discover** home page: headline, tagline, how a shared run works, upcoming runs, harvest teaser, producers as monograms (no photos), link to how it works.
- **My Box**: reservations with mini progress and a highlighted reconfirm prompt; look up any reservation or pledge by its 8-character reference (read-only).
- **Producer decision panel**: verdict, bullet bar to the target, "before it can proceed" from `LF.canTransition`, six KPIs. Producer console has its own dark header, separate from the visitor app.
- Design system (docs/design-system.md), self-hosted OFL fonts (Manrope, Playfair Display), original SVG artwork (js/art.js), new icon.
- `js/journey.js`: presentation rules only; no money maths of its own.
- Tests: 14 unit (tests/journey.test.js), 27 browser (tests/redesign-acceptance.mjs). 12 screenshots in docs/screenshots/.
### Changed
- Navigation: Discover · Runs · Harvest · My Box (bottom), producers in the header. All element IDs used by the logic and the original tests were kept.
- Producer percentage uses the same rounding as visitors (rounded down), so the two never disagree.
### Not changed
- Break-even maths, lifecycle gates, demo/pilot separation, anonymous tokens, database schema and access rules.

## 0.3.0 — 10 Dec 2026 (engineering audit fixes)
### Fixed
- An approved run could be scheduled after cancellations made it unviable. Scheduling now re-checks reconfirmed orders; every cancel, reconfirm or cost change re-checks the run and moves it back with a note.
- Missing analysis is never treated as viable.
- Harvest handling cost now applies only to orders expected to convert, not to all pledges.
- `validateProduct(null)` and other validators no longer throw; numeric inputs are checked.
- Missing courier quote no longer implies pooled delivery is cheaper.
- `finance.md` worked example corrected (6 × 180 = 1,080).
### Added
- Two no-show scenarios: cancelled before preparation (A) and no-show after preparation (B, used for approval and scheduling).
- Shared database: costs, trip inputs, reservation items and token hashes hidden from public reads; money rules and re-check enforced in SQL with row locks; PIN lockout; owner-only `set_organiser_pin`; no PIN in the seed file.
- Reservation and pledge recovery after a lost network response (ID and token saved before sending); one active reservation per run per phone; duplicate harvest-interest blocking; shared refresh.
- Packing list split into submitted vs reconfirmed; per-producer contribution table; 5-level harvest ladder.
- Tests: 23 unit, 30 browser (29 pass, 1 not run), 50 SQL checks.

## 0.2.0 — 9 Dec 2026 (Check-in 2 revision)
### Changed
- Repositioned as **seasonal demand aggregation and fulfilment planning**, keeping the original problem (producers lose festival customers) and community.
- Run viability now uses a **contribution-margin break-even** (unit cost, packaging, handling, trip cost, safety margin, no-shows) instead of a simple order threshold; courier comparison added; invalid and negative values handled.
- Runs follow a **lifecycle** with producer stock confirmation and customer reconfirmation; only reconfirmed orders count for approval.
- Reservations are **anonymous** (no name or phone); pledges are non-binding and withdrawable.
- "Confirm on WhatsApp" → **"Share reservation via WhatsApp"**; calendar entries **TENTATIVE** until scheduled.
- Harvest planning separates **interest** from a **planning estimate**.
- Demo and pilot data separated, with a visible mode bar.

### Added
- Supabase schema with RLS, RPC-only writes, hashed tokens, bcrypt organiser PIN; seed example; 23 SQL security checks.
- Packing list and CSV; pilot setup forms; reset demo.
- 15 unit tests, 22 browser tests (21 pass, 1 not run).
- Docs: finance, Supabase setup, operations, architecture, testing, limitations, sustainability, existing solutions, plan, evidence log.

## 0.1.0 — 9 Dec 2026 (first Check-in 2 draft)
- Single-page "Liwa Runs" prototype with threshold progress bars, pledges and WhatsApp confirmation.
