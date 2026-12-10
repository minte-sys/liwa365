# Shared database setup (Supabase free tier)

**Status: written and tested on a local PostgreSQL 16 database (50 of 50 checks passed, 10 Dec 2026). Not deployed: no Supabase project exists yet, and the two-device test has not been run.** Until it is, the public app runs in Demo mode, and Pilot mode keeps data only on one device.

## What the public (anon) key can and cannot do
| Public can read | Public cannot read |
|---|---|
| Producers: id, name, place | Production and packaging costs |
| Products: id, producer, name, price, season | Trip cost inputs (km, cost per km, other fixed, handling, safety, no-show, courier) |
| Runs: id, city, pickup, date, time, status, status note | Reservation items (who ordered what) |
| Reservation ids and statuses; pledge city, product, qty, status | Token hashes, organiser PIN hash |
| Aggregate progress per run (`public_run_progress()`) | Internal functions (`run_viability`, `set_organiser_pin`, …) |

These are PostgreSQL column and table privileges plus row-level security, not frontend hiding. The test file checks each "cannot read" line.

## Business rules enforced by the database
- All writes go through `SECURITY DEFINER` functions; direct inserts and updates are refused.
- `set_run_status` needs the organiser PIN and recomputes viability from the database inside a row lock (`SELECT … FOR UPDATE`):
  - producer review needs at least one reservation;
  - reconfirmation needs estimated break-even (scenario A) **and** stock confirmation;
  - approval needs reconfirmed orders to reach break-even (scenario B);
  - scheduling re-checks reconfirmed break-even and needs stock confirmation on record and fulfilment arranged.
- `cancel_reservation` locks the run, cancels, and re-checks: a run that no longer pays goes back to reconfirmation or producer review automatically. Cost or price edits in the Table Editor trigger the same re-check.
- `create_reservation` and `create_pledge` are idempotent: the same ID with the same token returns `exists` (ownership recovered after a lost response); the same ID with another token is refused.
- PIN: bcrypt hash; after 5 wrong attempts organiser functions lock for 15 minutes.

## Steps (about 20 minutes)
1. Create a free account at supabase.com and a new project (region closest to the UAE). Keep the database password in a password manager; it is never needed in this repository.
2. **SQL Editor** → paste and run `supabase/schema.sql`.
3. In a **separate** query, set the organiser PIN (10+ characters; not a date or repeated digit). Do not save this query in GitHub:
   ```sql
   select set_organiser_pin('type-a-long-pin-only-you-know');
   ```
4. Copy `supabase/seed-pilot.example.sql`, replace the example producer, products and run with **real details the producer agreed to share**, and run it. Keep the edited copy out of GitHub if it contains anything private.
5. **Project Settings → API**: copy the Project URL and the **anon / publishable** key into `config.js`. The anon key is designed to be public; the database privileges above protect the data. **Never paste the `service_role` or secret key**, a database password or the PIN into any file in this repository.
6. Commit `config.js`, push, open the GitHub Pages link, switch to **Pilot**.
7. Two-device test (needed before saying "shared database works"):
   - Phone A reserves → Phone B refreshes and sees the count change.
   - Phone A cancels → both see the count drop.
   - Organiser unlocks the Producer view with the PIN on a laptop → costs and packing list appear; they do **not** appear without the PIN.
   - Record each result in `docs/evidence-log.csv`.

## Remaining limits
- No rate limiting or CAPTCHA: anyone with the link can create anonymous reservations. Keep the pilot small, share the link only with real stall visitors, and rely on reconfirmation before any trip.
- One shared organiser PIN; no per-producer accounts. Stock confirmation is recorded by the organiser on the producer's behalf.
- Concurrency is handled with row locks, but concurrent use was not load-tested.
- I have not inspected the GitHub commit history for past secrets; only the current files were scanned (no keys found; `config.js` is empty).
