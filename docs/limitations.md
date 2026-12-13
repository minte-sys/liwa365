# Limitations and risks (updated 10 Dec 2026)

Status words used across these docs: **Implemented and tested** · **Implemented, not tested** · **Partial** · **Planned** · **Needs external configuration** · **Needs a partnership**.

## Product and evidence
- **No real users yet (Needs a partnership).** No producer or visitor has used Liwa365. Demo producers and prices are fictional. Demand for pooled runs is a hypothesis until the 15 Dec tests.
- **Crowded track.** Many Track 2 teams reconnect festival visitors with sellers. Liwa365's difference (break-even-gated pooled runs, producer approval, summer harvest interest) still has to be shown useful by a real producer.
- **Cost inputs are estimates** entered by the producer. Wrong costs give a wrong recommendation; the app shows every input next to the result so it can be checked.
- **Distances are approximate** (Abu Dhabi 230 km, Al Ain 290, Dubai 340, Sharjah 370, Ruwais/Madinat Zayed 110).
- **Harvest interest is non-binding.** The planning estimate uses a conversion rate the producer chooses (default 40%, an assumption, not data).
- **Trip cost is not split between producers.** The per-producer table shows each producer's own contribution before the shared trip cost; how they share the trip is their agreement.

## Shared database
- **Not live (Needs external configuration).** `supabase/schema.sql` is a template tested on local PostgreSQL 16 (50/50 checks). Until the owner creates a Supabase project, each browser keeps its own data.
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
