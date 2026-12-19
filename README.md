# Liwa365 — Liwa Runs

**A shared delivery network for Al Dhafra's family businesses, turning festival visitors into potential year-round customers.**

[![tests](https://github.com/minte-sys/liwa365/actions/workflows/tests.yml/badge.svg)](https://github.com/minte-sys/liwa365/actions/workflows/tests.yml)
![version](https://img.shields.io/badge/version-1.3.0-214E3B)
![languages](https://img.shields.io/badge/languages-Arabic%20%7C%20English-C5A059)
![licence](https://img.shields.io/badge/licence-MIT-555)

## 1. Liwa365 in one line

**Tasted it in Liwa? Pick it up in your city.** Festival visitors reserve dates, honey and crafts from several Al Dhafra family producers for one shared **city run** (for example Liwa → Dubai). The run only goes ahead when the reservations really cover the cost of the trip, the producer confirms stock and every buyer reconfirms. No payment in the app, no names, no phone numbers.

Tatweer Hackathon Edition 2 · Track 2: Community · solo builder · Al Dhafra, UAE · version 1.3.0 (19 Dec 2026, final release for submission)

## 2. Live link

- **Try it:** https://minte-sys.github.io/liwa365/?lang=en (English, for reviewers) · https://minte-sys.github.io/liwa365/ (opens in Arabic, the default; tap "English" at the top).
- Both open in **Demo** mode with fictional producers, prices and orders, labelled on every screen. **Pilot** mode (button at the top) uses a shared test database with clearly marked TEST producers.
- On a phone: "Add to Home Screen" makes it open like an app, and My Box still shows without signal.

## 3. Demo video

▶ **Demo video (under 3 minutes): link to be added here before submission.**

Until then, this short recording shows the main path: choose Dubai, reserve Khalas dates, the Trip Receipt, add the honey, the van at the gate, the pickup card in My Box, then the Arabic home page.

<p align="center"><img src="docs/demo.gif" width="300" alt="Demo: choose Dubai, open Khalas dates, reserve, see the Trip Receipt (dates only at 79% against dates plus Sidr honey at 100%), add the honey, the van waits at the gate, the pickup card in My Box, then the Arabic home page"></p>

## 4. Problem and who it is for

Liwa family producers get a burst of customers during the winter festival season, then lose them. Reconnecting on WhatsApp is easy and free. The hard part is **delivery**: one box to one customer in Abu Dhabi or Dubai is rarely worth a 460–680 km round trip, and the produce visitors want most (fresh rutab) is harvested in **summer**, six months after the winter festival.

- Distances from Liwa (approximate): Abu Dhabi ~230 km, Al Ain ~290 km, Dubai ~340 km.
- Season gap: Liwa International Festival runs 11 Dec 2026 – 2 Jan 2027; the 22nd Liwa Dates Festival (rutab) ran 14–23 July 2026 with 465+ farmers (Abu Dhabi Heritage Authority).
- **Not yet proven:** I have not interviewed real Liwa producers about their delivery costs or lost customers. The problem is a reasoned hypothesis from distances and seasons, not measured demand.

Who it is for:
- **Producers:** Liwa and Al Dhafra family businesses (dates, dibs, honey, Sadu crafts).
- **Visitors:** festival guests who live in Abu Dhabi, Al Ain, Dubai and other cities.
- **Organiser:** a producer or volunteer who runs the pilot with one PIN.

## 5. Solution

1. At a stall, a QR card opens **one product**: maker, pack size, price, pickup city and place, date, and how close the run is to its target.
2. The visitor reserves for pickup in their city, **anonymously**. They get an 8-character reference and a **My Box** on their phone, with one clear next step for each reservation; cancelling, the run page and copying the private link are folded under "More options".
3. Many small orders from **several producers** share one trip. The producer console shows **break-even** from contribution margin (price − unit cost − packaging − handling), not revenue, and compares a dedicated trip, the producer's own journey, a courier and waiting.
4. A run moves Collecting → Producer review → Customer reconfirmation → Approved → Scheduled → Completed (or Cancelled). Reaching 100% never confirms delivery by itself.
5. For summer rutab, the visitor **registers interest** instead (not an order), so producers see July demand in December.
6. **The Missing Piece** (v1.2): when a run is short, the box shows up to three small combinations of this run's products that would bring it to its target. Each one is re-checked with the same break-even engine before it is shown, ranked by the lowest extra spend, and added only if the visitor taps Add. "Keep my current box" is just as visible. Shown in Demo and to the organiser; in the shared pilot visitors have no cost data, so they keep the server's "about N more orders" line.
7. **Invisible Passenger** (v1.2): the organiser can declare a journey that happens anyway (city, date, space, detour, extra cost, cool transport). The console compares A a dedicated trip, B that journey (extra costs only), C a courier and D waiting, lists what still needs confirming, blocks the journey when it is full, too late or not cool enough, and re-checks the run when the journey is cancelled. Visitors see at most one line: "An existing journey may help bring this run to your city."
8. **Liwa Time Capsule** (v1.2): in the Harvest tab a visitor can seal a private note for the rutab season, with or without registering interest. The note stays only in that browser, opens on 1 July (or early on request), can be deleted, and has a calendar reminder that holds no note or reference. It says plainly which of general season / producer listing / interest / reservation / purchase is true.
9. **With / without my box** (v1.2): in My Box, a reservation can show the same run with and without that box (same engine, same van). If the run was already at its target without it, it says so instead of claiming the box made the trip happen.
10. **Two families. One journey.** On the Trip Receipt, when a product from a second Liwa family would bring the trip to its target, the receipt says so with the real numbers. If the trip was already at its target, it never claims the visitor unlocked it.
11. **This journey at a glance** (producer console): five answers first (reservations, what to prepare, is it worth the trip, what is holding it back, next step), with the full revenue / costs / contribution / target breakdown one tap away.
12. **What if?** (v1.2, producer console): a simulator for extra similar orders, a price change, cost per km, safety margin and fulfilment option. It works on copies only, is labelled "Simulation only", never saves, and has a reset.

## 6. 60-second judge walkthrough

**Fastest way:** open https://minte-sys.github.io/liwa365/?lang=en#tour (Demo only). A six-step tour drives the real screens: discover Khalas dates → reserve for Dubai → The Missing Piece → Two families, one journey → what the producer sees (and the Invisible Passenger) → summer harvest and the Time Capsule. Previous / Next / Exit at the bottom; "Restart demonstration" asks twice before it erases your demo changes. It never runs in Pilot mode.

Or by hand:

1. Open https://minte-sys.github.io/liwa365/?src=qr&lang=en#product=demo-khalas (what a stall QR card opens).
2. Under "Pickup city" choose **Liwa → Dubai**, tap **Reserve for pickup**. You get a reference. Nothing is paid.
3. Read the **Trip Receipt** (section 7) and tap **Add Sidr honey to my box**. The van reaches the gate: "Target reached. Awaiting producer review."
4. Tap **Open My Box**: the reservation, its pickup card and **one next step** ("Next: orders close on …") with **Remind me to check this run**, which saves a calendar alert on your phone. Liwa365 sends no messages.
5. Tap **Producers** (top): the Dubai run's break-even, Smart Rescue options and the packing list. The demo can never schedule a real delivery.
6. Tap **عربي** (or **English**) at the top at any point: the whole app, producer console included, switches language without losing your place.

## 7. Trip Receipt demo: one jar of honey can make a shared trip possible

In the demo, one box of Khalas dates (AED 45) leaves the Dubai run at **79%** of what the trip costs. The receipt then shows two versions of the same route side by side:

| Dates only | Dates + Sidr honey |
|---|---|
| AED 45 · Dubai run at 79% | AED 135 · Dubai run at 100% |

The date farm and the beekeeper appear as two maker cards whose routes meet at one Dubai pickup point. If the visitor adds the honey, the van reaches the gate: **"Target reached. Awaiting producer review."** It does not drive away, because reaching the number is not a delivery promise. "Keep my dates only" is as big and clear as the add button. A purchase from one Liwa maker can help another maker's order reach the city. (Demo only; the numbers come from the same break-even engine the producer sees.)

## 8. Changes since Milestone 3 (15 Dec)

On 15 Dec two friends tested the live pilot on their own iPhones ([record](docs/user-testing-15dec.md)). Both reserved, found the reservation in My Box and cancelled it. What I changed after that:

| What the testers showed me | What I changed | Version |
|---|---|---|
| Both said the voice chat could be better | Calmer, slower read-aloud (Arabic 0.88, Hindi 0.9, English 0.92), a "Slower" option that is remembered, long answers read sentence by sentence, better device voices picked first | v0.8.0 |
| Tester 1 opened the link inside Telegram's browser, which keeps its own My Box | "Copy your reference" and "Copy private link for Safari or Chrome": the private link moves the reservation to the other browser with the right to cancel; a notice in Telegram, Instagram and WhatsApp browsers; "Find my reservation" in My Box | v0.8.0 |
| It was not always clear what happens after reserving | "Reserve now. No payment today. If the run goes ahead, you'll be asked to reconfirm." and a pickup card in My Box (where, when, what, confirmed or not) | v0.8.0 |
| Visitors need to know how long they have | "Orders close in N days" on runs and products; a "remind me when rutab is in season" calendar file or WhatsApp note to yourself; product page starts with the picture, pack, price, maker and pickup city | v0.8.1 |
| The page should say the visitor's job in seconds | New headline "Tasted it in Liwa? Pick it up in your city." with the cities right under it; the Trip Receipt (one jar of honey can make a shared trip possible); the Arabic demo fully in Arabic; "Register interest" instead of "reserve" for summer rutab | v1.0.0 |
| A pilot has to be trustworthy and easy to use at a stall | Works offline and can be added to the home screen; WhatsApp share preview; printable A6 QR card in Arabic and English; privacy and pilot terms page; organiser numbers and CSV straight from the data; the chat has its own colours | v1.0.0 |
| The tests must run on GitHub too | Automatic tests on every upload (blank config, so tests never touch the live pilot), files loaded with a version so old cached files can't mix in, Arabic headline direction fixed, test waits made steady for slower computers | v1.0.1 |
| A reservation can feel like it disappears after you close the page | **Stay connected:** My Box shows one next step per reservation (check the run → reconfirm → collect); "Remind me to check this run" saves a calendar alert for the evening orders close; "Add pickup to my calendar" appears only when the run is scheduled with a real date, time and place (UAE time). No reference or private link goes into the files, and no messages are sent | v1.0.2 |
| The app opens in Arabic, so Arabic must be complete | The producer console, pilot setup, error messages and late run stages are now Arabic too; a new automated test walks every screen in every run stage and fails on leftover English ([report](docs/arabic-localisation-report.md)) | v1.0.2 |

Not from the testers, my own decision before the deadline: **v1.1 visual upgrade** (artwork and animation only, no change to money, reservations or data): richer product illustrations, a 2.5D Liwa Box that fills and seals, a golden-hour Liwa hero, a van that follows the road to a traditional gate that stays closed until the producer reviews, city skylines, a Trip Receipt picture where two makers' tracks meet, and a downloadable "From Liwa, with love." postcard with no reservation code in it. Optional painted-image slots and prompts: [art/products/README.md](art/products/README.md).

Also my own decision, not from the testers: **v1.2 innovation features** (section 5, items 6–10): The Missing Piece, Invisible Passenger, the Liwa Time Capsule, "with / without my box" and the What if? simulator. They all use the existing break-even engine and add no new money rule. The database change for Invisible Passenger is a separate migration file ([supabase/migration-v1.2-invisible-passenger.sql](supabase/migration-v1.2-invisible-passenger.sql)); the app still works on the old database without it.

And the **v1.3 final release** (product polish, no new money rule): the home page now leads with the products ("From Liwa, with love": picture, maker, price and the next trip to your city), a three-step "Not a shop. A shared journey." with the honest limits folded below, and the vision line at the end; "Two families. One journey." on the Trip Receipt; "This journey at a glance" at the top of the producer console; My Box keeps one next step per reservation and folds the rest; a Demo-only 60-second tour. Fewer boxes and repeated notes, the same features.

Full history: [CHANGELOG.md](CHANGELOG.md).

## 9. Real-user testing evidence

One round so far: **15 Dec 2026, two friends, remote, their own iPhones, live Pilot mode** ([full record with screenshots](docs/user-testing-15dec.md)). A blank form for the next round: [docs/user-testing-round2.md](docs/user-testing-round2.md).

| | What |
|---|---|
| **Said** | Both: "the voice chat could be better." |
| **Observed** | Both went from the link to a reservation, found it in My Box and cancelled it without help (references CB669180 and 6E2076D2). The run moved 44% → 48% → 50%. On the producer side the packing list went from 4 to 5 honey reservations. Tester 1's link opened inside Telegram's own browser. |
| **Inferred (my reading, not tested)** | A reservation made in an in-app browser can get "lost" when the visitor later opens Safari. Visitors may not come back by themselves before the order deadline. |
| **Changed** | Calmer read-aloud and a "Slower" option; copy reference and private link for Safari or Chrome; "Find my reservation"; pickup card; order deadline; Stay connected next steps and calendar files (section 8). |
| **Retested** | Automated tests only (section 14). **The same two friends have not re-tested** the changes, and nobody has listened to the new voice settings on a real iPhone. |
| **Not verified** | Any real producer's interest, costs or go/no-go; real visitors at the festival; demand per city; whether people use the calendar reminders. |

## 10. What is new compared with existing solutions

Most festival projects reconnect visitors and sellers on WhatsApp or a marketplace. Open Food Network aggregates multi-producer orders but does not decide whether a 460 km trip pays; Too Good To Go is about surplus, not remote producers. Liwa365 combines:
- **break-even-gated pooled runs**: a run goes ahead only if the reservations cover the trip, with a safety margin and two no-show cases;
- **producer approval and buyer reconfirmation** before anything is prepared;
- the **Trip Receipt**: one item from a second maker can close the gap, shown with both totals before anything changes;
- **winter-to-summer interest** for rutab, so December visitors connect to July supply;
- **The Missing Piece**: suggestions that are verified to close a shared trip's gap, never just "you may also like";
- **Invisible Passenger**: a journey that already happens counts only for its extra cost, compared side by side with a dedicated trip, and is re-checked when it is cancelled.

Full comparison, including names I could not verify: [docs/existing-solutions.md](docs/existing-solutions.md).

## 11. Economic feasibility and impact

All numbers below are the **fictional demo** numbers, there to show how the engine reasons. No real producer's costs have been entered.

- Abu Dhabi demo run: 230 km each way at AED 0.60/km plus AED 100 other fixed costs = **AED 376 trip cost**, AED 413.60 target with a 10% safety margin. Each average order brings about AED 73 of contribution (not AED 180 of sales).
- With 10% of buyers cancelling **before** packing, 7 orders cover it; in the stricter case where no-shows happen **after** packing (their costs are still paid), 8 orders are needed. Below that the app says "not yet" and promises nothing.
- Pooled cost per order at 8 orders: 376 / 8 = **AED 47**. A courier quote of AED 35 per order (demo value) is cheaper until about **11 orders** (376 / 35 ≈ 10.7). The producer console shows this comparison instead of hiding it: if a courier wins, that is a valid answer.
- Running cost of the service: **AED 0** (GitHub Pages, Supabase free tier, no paid APIs, no payment processing).
- Possible impact, **not measured**: more repeat sales per festival visitor for remote producers, fewer empty trips, and July demand visible in December. None of this is proven until a real producer runs a real trip.

Formulas: [docs/finance.md](docs/finance.md).

## 12. Architecture

```mermaid
flowchart LR
  V["Visitor phone<br/>(Arabic or English)"] -->|reserve, cancel, reconfirm| APP["Static app on GitHub Pages<br/>index.html + js/"]
  APP --> F["js/finance.js<br/>break-even, Smart Rescue,<br/>Trip Receipt suggestion"]
  APP --> J["js/journey.js<br/>van, gate, pickup card,<br/>order deadline"]
  APP --> D["js/data.js"]
  D -->|Demo| LS["This phone only<br/>(fictional data)"]
  D -->|Pilot| SB[("Supabase / PostgreSQL<br/>schema.sql: money rules,<br/>secret-key checks, PIN")]
  O["Organiser<br/>(PIN)"] -->|approve, pack, CSV| APP
  SW["sw.js<br/>offline copy of the app"] -.-> APP
```

Static HTML, CSS and JavaScript on GitHub Pages, no build step: `js/finance.js` (money and lifecycle rules, no screen code), `js/journey.js` (visitor rules: van, pickup card, order deadline, Stay connected calendar files), `js/data.js` (this phone in Demo, Supabase in Pilot), `js/app.js` (screens), `js/i18n-site.js` (Arabic), `js/art.js` (original SVG artwork), `supabase/` (schema, seed example, SQL tests). More: [docs/architecture.md](docs/architecture.md).

## 13. Privacy and security

- No names, phone numbers, emails, accounts or payments. No cookies, analytics or ads.
- Each reservation has a random secret key kept on the visitor's phone; the shared database stores only its SHA-256 hash.
- Producers' costs and the items in each reservation are hidden from public reads; organiser actions need a PIN, with lockout after repeated wrong PINs. All writes go through database functions.
- The new calendar files carry only the public run link, never the reference, the secret key or the private link (tested). The WhatsApp message a visitor chooses to send to a producer includes the 8-character reference, which is not secret on its own.
- Only the Supabase **publishable** key is in `config.js`; never a `service_role` key, database password or PIN.
- Visitor wording in Arabic and English: the in-app [Privacy and pilot terms](https://minte-sys.github.io/liwa365/#privacy) page.

## 14. Testing

Every upload runs all tests on GitHub (badge at the top, `.github/workflows/tests.yml`). The workflow writes a blank `config.js` first, so tests never touch the live pilot database.

```
python3 -m http.server 8000          # the app: open http://localhost:8000
node --test tests/*.test.js          # money, journey and Stay connected rules
node tests/v11-l10n-acceptance.mjs   # any browser suite in tests/*.mjs runs the same way (Node 22 + Chrome)
```

Results for v1.3.0 (19 Dec 2026), with exact numbers per suite: [docs/testing.md](docs/testing.md) §3q. 86 unit tests, thirteen browser suites in headless Chrome with 265 tests (including the Arabic sweep, the v1.2 innovation suite, the v1.3 release suite and the two-phone test against the real `schema.sql` on local PostgreSQL 16) and 92 SQL checks, all passing. One browser test is **not run** because it needs the real Supabase project. Tested in headless Chrome at 320–1440 px in English and Arabic; real phones only in the 15 Dec user test.

## 15. Limitations

- **No real producer has joined.** Demo and pilot producers, prices and pickup points are fictional or test data.
- Two testers, both friends, one round. No festival visitors yet.
- Arabic has not been checked by a native speaker ([what to check](docs/arabic-localisation-report.md)).
- No notifications: Liwa365 sends no messages. Visitors must save the calendar alert or come back.
- The order deadline is shown but not enforced by the database; the organiser closes the run.
- One organiser PIN for the whole pilot; no per-producer accounts yet.
- The Missing Piece runs in the browser, so in the shared pilot it is shown only to the unlocked organiser (visitors have no cost data there). A server-side version would be the next step.
- Invisible Passenger tracks one journey per run; one vehicle shared by two runs is not tracked. Cool transport and the journey date are checked in the app; the database's own viability check knows capacity but not those two.
- Time Capsules live in one browser only; clearing browser data deletes them.
More: [docs/limitations.md](docs/limitations.md).

## 16. Sustainability and next pilot

- Costs nothing to run; plain open-source code a student can maintain.
- Pooled runs only happen when they pay for themselves, so they do not depend on subsidies.
- **Next pilot (planned, nothing agreed):** one Liwa producer, one city (Abu Dhabi), one real run: the producer enters real costs, puts the A6 QR card on the stall, and we see whether reservations reach break-even. Then a second round of user testing with the blank form in [docs/user-testing-round2.md](docs/user-testing-round2.md).
More: [docs/sustainability.md](docs/sustainability.md).

## 17. AI tools used

- **Claude (Anthropic)** helped write and test code and documents at my direction; I reviewed and uploaded everything myself.
- **ChatGPT** helped draft the Check-in 1 problem statement and reviewed the app.
- The app itself uses **no AI**: the Ask Liwa helper answers from fixed rules and the app's own data. The problem is arithmetic and coordination, and AI would not make it more trustworthy.

## 18. Licence

MIT (see [LICENSE](LICENSE)). Demo producers, products and prices are fictional. Fonts in `fonts/` are under the SIL Open Font License (licence files included). All illustrations are original SVG made for this project; none shows a real producer or product.
