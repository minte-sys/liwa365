# Limitations and risks (updated 13 Dec 2026, v0.5)

Status words used across these docs: **Implemented and tested** · **Implemented, not tested** · **Partial** · **Planned** · **Needs external configuration** · **Needs a partnership**.

## Product and evidence
- **No real users yet (Needs a partnership).** No producer or visitor has used Liwa365. Demo producers and prices are fictional. Demand for pooled runs is a hypothesis until the 15 Dec tests.
- **Crowded track.** Many Track 2 teams reconnect festival visitors with sellers. Liwa365's difference (break-even-gated pooled runs, producer approval, summer harvest interest) still has to be shown useful by a real producer.
- **Cost inputs are estimates** entered by the producer. Wrong costs give a wrong recommendation; the app shows every input next to the result so it can be checked.
- **Distances are approximate** (Abu Dhabi 230 km, Al Ain 290, Dubai 340, Sharjah 370, Ruwais/Madinat Zayed 110).
- **Harvest interest is non-binding.** The planning estimate uses a conversion rate the producer chooses (default 40%, an assumption, not data).
- **Fair Share is a calculator, not a decision.** It shows five ways to split the shared cost; producers must agree one. The app does not record the agreement.

## Shared database
- **Not live (Needs external configuration).** `supabase/schema.sql` is a template tested on local PostgreSQL 16 (85/85 checks in v0.5, including upgrade from v0.4). Until the owner creates a Supabase project, each browser keeps its own data.
- **Server enforces money rules (Implemented and tested locally).** Break-even, stock confirmation and fulfilment are checked inside `set_run_status` with row locks, and cancellations or cost changes send a run back automatically. This has not been tested under concurrent real traffic.
- **Costs are hidden from public reads (Implemented and tested locally).** Visitors can read product names, prices and run progress only; costs, trip inputs, reservation items and token hashes need the organiser PIN.
- **Single organiser PIN.** No per-producer accounts. After 5 wrong PINs the PIN is locked for 15 minutes.
- **No rate limiting or CAPTCHA.** Anonymous reservations can be faked; reconfirmation before approval reduces but does not remove this.
- **Credential hygiene.** The repository files contain no keys or PINs (checked 10 Dec by text search of the current files). **The GitHub commit history has not been inspected.** Never commit the `service_role` key, a database password or a real PIN.

## Device and privacy
- **Device tokens can be lost** if the visitor clears browser data or changes phone; they then cannot cancel online and should tell the producer. Pending submissions are kept so a lost network response can be retried safely.
- **No names, phone numbers or payments** are collected. WhatsApp sharing is started by the visitor.
- **English only** for now (Arabic planned).

## Operations
- **Food safety, packing and transport** are the producers' responsibility; the app does not certify anything.
- **Payment** happens at pickup, outside the app.

## Redesign (13 Dec 2026)
- The journey percentage is an **estimate** from the producer's entered costs; visitors see only the percentage and reservation count. In shared mode it comes from the database's public progress.
- The harvest timeline is a **general UAE date-palm calendar**, not a farm report. There is no producer update or notification feature.
- Product pictures are illustrations chosen from the product name; real product photos need the producer's permission and are not included.
- No offline mode or service worker (there was none before either).
- Interface is English only; Arabic fonts are fallbacks only.
- Layout tested in headless Chrome at 320–1280 px, not on real phones or with a screen reader.

## v0.5 (13 Dec 2026)
- **Smart Rescue only compares options that were entered.** It cannot know about a producer's journey or a courier price unless someone types it in. Courier cost assumes every active order is shipped; door delivery needs addresses that Liwa365 does not collect.
- **Liwa Intelligence is a fixed set of rules** (`docs/algorithms.md`). It is only as good as the costs, distances and conversion rate entered. It is not AI and does not learn.
- **City wishes are non-binding interest.** Anyone with the link can add them (no CAPTCHA). Price expectations are visible to producers only, as a median.
- **Proposed runs** use approximate distances and template costs until the producer edits them. Visitors see them labelled "proposed".
- **QR visit counts** work only in the shared pilot (once per tab session, daily totals). They are not unique visitors.
- **Living Oasis** sizes palms by activity in this app only; it is an illustration.
- **Producer updates** ("genuine producer updates where available") are not implemented: there is no update feed. Saved producers show the producer's own season text and open runs only.
- **New Supabase functions** (`create_wish`, `log_visit`, `organiser_set_fulfilment`, `organiser_save_*`) are tested on local PostgreSQL 16 and in the browser against the local adapter; the browser has **not** been run against a real Supabase project.
- **Onboarding save-and-resume** keeps unfinished typing on the same device only.
