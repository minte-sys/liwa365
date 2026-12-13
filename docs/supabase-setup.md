# Shared database setup (Supabase free tier), step by step on Windows

**Status (13 Dec 2026): the v0.5 schema is written and tested on a local PostgreSQL 16 database (85 of 85 checks passed, including an upgrade from the v0.4 schema). It is not deployed: no Supabase project exists yet, and the two-phone test has not been run.** Until you complete these steps, the public app runs in Demo mode, and Pilot mode keeps data on one device only. Do not describe shared demand as working until step 9 is done and recorded.

Paths below assume your copy of the repository is in `D:\minte download\liwa365`; use your real folder if it differs. Time needed: about 25 minutes. Cost: AED 0 (Supabase Free plan). You need: a laptop with a browser, your GitHub Desktop or PowerShell, and two phones for the test.

## What stays secret, and where
| Item | Where it lives | Ever in GitHub or the website? |
|---|---|---|
| Project URL (`https://xxxx.supabase.co`) | `config.js` | Yes, it is public by design |
| **Publishable key** (`sb_publishable_…`) or legacy **anon** key (`eyJ…`) | `config.js` | Yes, it is public by design; the database rules below protect the data |
| Secret key (`sb_secret_…`) or legacy `service_role` key | Supabase dashboard only | **Never** |
| Database password | Your password manager | **Never** |
| Organiser PIN | Your head / password manager; typed into the app's producer view | **Never** (stored in the database only as a bcrypt hash) |

## What the public key can and cannot do
| Public can read | Public cannot read |
|---|---|
| Producers: id, name, place, category, story, seasons, photo URL | Production and packaging costs |
| Products: id, producer, name, price, season, category, weight | Trip and fulfilment inputs (km, cost per km, other fixed, handling, safety, no-show, courier quote, journey cost, capacity, note) |
| Runs: id, city, pickup, date, time, status, status note, fulfilment option, proposed flag | Reservation items (who ordered what) |
| Reservation ids and statuses; pledge and wish city, product or category, qty, window, status | Price expectations from wishes, token hashes, organiser PIN hash, visit counts |
| Aggregate progress per run (`public_run_progress()`) | Internal functions (`run_viability`, `set_organiser_pin`, …) |

These are PostgreSQL column and table privileges plus row-level security, not frontend hiding. `supabase/test-schema.sql` checks every "cannot read" line.

## Business rules enforced by the database (cannot be bypassed through the API)
- All writes go through `SECURITY DEFINER` functions; direct inserts and updates are refused.
- `set_run_status` needs the organiser PIN and recomputes viability inside a row lock for the run's **selected fulfilment option** (dedicated trip, existing journey or courier):
  - producer review needs at least one reservation;
  - reconfirmation needs estimated break-even (scenario A) **and** stock confirmation;
  - approval needs reconfirmed orders to reach break-even (scenario B);
  - scheduling re-checks reconfirmed break-even and needs stock confirmation and fulfilment arranged. Reaching the target never schedules anything by itself.
- `organiser_set_fulfilment` (Smart Rescue switch) refuses options that were not entered (no confirmed journey, no courier quote). After reconfirmation it sends the run back to producer review and resets every reconfirmation, because the terms changed.
- `organiser_save_run` can create proposed runs and edit costs, but **cannot change status or the selected option**; if you delete the selected option's data, the run falls back to a dedicated trip and is re-checked.
- `cancel_reservation` locks the run, cancels, and re-checks: a run that no longer pays goes back automatically. Cost edits trigger the same re-check.
- `create_reservation`, `create_pledge` and `create_wish` are idempotent: the same ID with the same token returns `exists` (no duplicates on retry); the same ID with another token is refused.
- `log_visit` only increments a daily total per producer and source (QR or link). No IP, device or person is stored.
- PIN: bcrypt hash; after 5 wrong attempts organiser functions lock for 15 minutes.

## Steps

### 1. Create the project (5 min)
1. Open <https://supabase.com> and click **Start your project**. Sign up with GitHub or email.
2. Click **New project**. Organisation: your personal one. **Name:** `liwa365-pilot`. **Database password:** click **Generate a password**, then save it in your password manager (you will not need it for this app). **Region:** choose the one closest to the UAE that is offered (for example a Middle East or Mumbai/Frankfurt region). **Plan:** Free.
3. Click **Create new project** and wait 1–2 minutes until the dashboard says the project is ready.

### 2. Create the tables and rules (3 min)
1. On your PC, open `D:\minte download\liwa365\supabase\schema.sql` in Notepad (right-click → **Open with** → **Notepad**). Press **Ctrl+A**, then **Ctrl+C**.
2. In Supabase, left menu → **SQL Editor** → **New query**. Click in the editor, press **Ctrl+V**, then click **Run** (or **Ctrl+Enter**).
3. You should see "Success. No rows returned". If you see an error, copy its first line and send it to me; do not edit the file by hand.
   - Already ran the v0.4 schema in this project? Running the v0.5 file on top is safe: it only adds columns and functions.

### 3. Set the organiser PIN (1 min)
1. **SQL Editor** → **New query** (a separate one; do not save it).
2. Type, with your own PIN of 10+ characters (not a date or repeated digits):
   ```sql
   select set_organiser_pin('type-a-long-pin-only-you-know');
   ```
3. Click **Run**. Expected result: `ok`. Then close the tab without saving. Never put this PIN in any file.

### 4. Add the real pilot producer (5 min)
1. Open `supabase\seed-pilot.example.sql` in Notepad and **Save As** a new file **outside** the repository, for example `D:\minte download\liwa365-private\seed.sql`.
2. Replace the example name, place, story, products, prices and costs with details the producer agreed to share. Leave the optional journey and courier lines commented out unless the producer confirmed a journey or you have a real courier quote.
3. Paste it into a new SQL Editor query and click **Run**.
4. Check: left menu → **Table Editor** → `producers`, `products`, `runs` show your rows.

### 5. Copy the two public values (2 min)
1. Left menu → **Project Settings** (gear icon) → **API Keys**. Copy the **Publishable key** (starts with `sb_publishable_`). If your project only shows legacy keys, copy the **anon / public** key (starts with `eyJ`).
2. Still in Project Settings → **Data API** (or the **Connect** button at the top), copy the **Project URL** (`https://xxxx.supabase.co`).
3. **Do not copy** the secret key or `service_role` key.

### 6. Put them in `config.js` (2 min)
1. Open `D:\minte download\liwa365\config.js` in Notepad.
2. Paste between the quotes:
   ```js
   window.LIWA_CONFIG = {
     SUPABASE_URL: 'https://xxxx.supabase.co',
     SUPABASE_ANON_KEY: 'sb_publishable_xxxxxxxx'
   };
   ```
3. Save. Before committing, check in PowerShell that no secret slipped in:
   ```powershell
   cd "D:\minte download\liwa365"
   Select-String -Path *.js,js\*.js,supabase\*.sql -Pattern "sb_secret_|service_role|set_organiser_pin\('" | Select-Object Path, LineNumber, Line
   ```
   The only acceptable matches are comment lines in `config.js`, the `set_organiser_pin` function definition in `schema.sql`, and its comment in `seed-pilot.example.sql`.

### 7. Publish (3 min)
Commit and push yourself (I never push for you):
```powershell
cd "D:\minte download\liwa365"
git add config.js
git commit -m "Connect pilot to the shared Supabase database"
git push
```
Wait about a minute, then open <https://minte-sys.github.io/liwa365/> and tap **Pilot**. The purple bar should say "PILOT MODE · real test data · shared database". If it says "saved on this device only", the page is still cached: hard-refresh with **Ctrl+F5**.

### 8. Unlock the producer view (1 min)
On the laptop: tap the store icon (producer view) → type the organiser PIN → **Unlock producer view**. Costs, Smart Rescue, Fair Share and the packing list appear. On a phone without the PIN they must not.

### 9. Two-phone test (needed before saying "shared database works")
Follow `docs/two-phone-test.md` and record each result in `docs/evidence-log.csv`.

## Remaining limits
- No rate limiting or CAPTCHA: anyone with the link can create anonymous reservations and wishes. Keep the pilot small and rely on reconfirmation before any trip.
- One shared organiser PIN; no per-producer accounts. Stock confirmation is recorded by the organiser on the producer's behalf.
- Concurrency uses row locks but was not load-tested.
- The Free plan pauses a project after a period of inactivity; open the dashboard before the pilot day to wake it.
- The commit history was not audited for past secrets; only the current files were scanned.
