# Liwa365 — Liwa Runs

[![tests](https://github.com/minte-sys/liwa365/actions/workflows/tests.yml/badge.svg)](https://github.com/minte-sys/liwa365/actions/workflows/tests.yml)
![version](https://img.shields.io/badge/version-1.0.0-214E3B)
![languages](https://img.shields.io/badge/languages-Arabic%20%7C%20English-C5A059)
![licence](https://img.shields.io/badge/licence-MIT-555)

**Tasted it in Liwa? Pick it up in your city.**

Liwa365 helps Al Dhafra family producers decide when a delivery trip to a city is worth making. Festival visitors reserve dates, honey and crafts for a shared **city run** (for example Liwa → Dubai). The run only goes ahead when the reservations cover the real cost of the trip, the producer confirms stock and everyone reconfirms. No payment in the app, no names, no phone numbers.

Tatweer Hackathon Edition 2 · Track 2: Community · solo builder · Al Dhafra, UAE

- **Try it:** https://minte-sys.github.io/liwa365/ (opens in Arabic; tap "English" at the top) or https://minte-sys.github.io/liwa365/?lang=en. Both open in **Demo** mode with fictional producers, clearly labelled.
- **Install it:** on a phone, open the link and choose "Add to Home Screen". It then opens like an app and still shows My Box without signal.
- **Status (18 Dec 2026, v1.0.1):** working prototype in Arabic and English. On 15 Dec two friends tested the live pilot on their iPhones ([record](docs/user-testing-15dec.md)). **No real producer has joined yet.** Demo makers, prices and orders are fictional.

<p align="center"><img src="docs/demo.gif" width="300" alt="Demo: choose Dubai, open Khalas dates, reserve, see the Trip Receipt (dates only at 79% against dates plus Sidr honey at 100%), add the honey, the van waits at the gate, the pickup card in My Box, then the Arabic home page"></p>

### The 3-second idea: one jar of honey can make a shared trip possible
In the demo, one box of Khalas dates (AED 45) leaves the Dubai run at **79%** of what the trip costs. The receipt then shows two versions of the same route side by side:

| Dates only | Dates + Sidr honey |
|---|---|
| AED 45 · Dubai run at 79% | AED 135 · Dubai run at 100% |

The date farm and the beekeeper appear as two maker cards whose routes meet at one Dubai pickup point. If the visitor adds the honey, the van reaches the gate: **"Target reached. Awaiting producer review."** It does not drive away, because reaching the number is not a delivery promise. "Keep my dates only" is as big and clear as the add button. A purchase from one Liwa maker can help another maker's order reach the city. (Demo only; the numbers come from the same break-even engine the producer sees.)

### Changes since Milestone 3 (15 Dec)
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

Not changed yet: no real producer has joined, and the voices have not been re-tested by the same friends on their iPhones.

### What's new in v1.0.0
- New homepage that leads with the visitor's job: "Tasted it in Liwa? Pick it up in your city.", with the city choices right under it.
- The Trip Receipt (above).
- The Arabic demo is finished: fictional makers, products and pickup points have Arabic names in Arabic, and the summer button says what it does: "سجّل اهتمامك برطب الصيف" (register interest), not "reserve".
- Installable app (web manifest, icons) with offline viewing: the app opens without signal and shows the last loaded runs with a dated notice; reserving still needs internet.
- WhatsApp and social share preview (title, description and picture).
- Printable A6 stall card in Arabic and English with the product's QR code ([sample PDF](docs/print/liwa365-a6-card-demo-honey.pdf)).
- [Privacy and pilot terms](https://minte-sys.github.io/liwa365/#privacy) page in Arabic and English that matches what the app really stores.
- Organiser "Pilot numbers": real counts from the data and a reservations CSV with no names or phone numbers. Demo numbers are labelled "do not quote".
- Tests run automatically on GitHub on every upload (badge above). Lighthouse on a local copy: performance 95–96, accessibility 100, best practices 100, SEO 100.

### How it fits together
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
More diagrams: [docs/architecture.md](docs/architecture.md).

### How to run it
```
# 1. the app (no build step, no install)
python3 -m http.server 8000          # then open http://localhost:8000

# 2. the tests (Node 22 and Google Chrome)
node --test tests/*.test.js          # money rules and journey rules
node tests/v10-acceptance.mjs        # any browser suite in tests/*.mjs runs the same way
```
The two-phone test needs a local PostgreSQL 16 (see [docs/testing.md](docs/testing.md)). The GitHub workflow in `.github/workflows/tests.yml` runs every suite, the SQL tests and the two-phone test on a throwaway database. The shared pilot database is optional: [docs/supabase-setup.md](docs/supabase-setup.md).

---

## 0. Demo path: "I tasted this in Liwa. I want it again in my city." (v0.7)
A festival stall shows a QR card for **one product**. Scanning it opens that product, and the visitor can reserve just that item for pickup in their city.

**Try it (Demo mode: fictional producers and prices, clearly labelled)**
- English: https://minte-sys.github.io/liwa365/?src=qr&lang=en#product=demo-honey
- Arabic (default): https://minte-sys.github.io/liwa365/?src=qr#product=demo-honey
- Other demo products: `demo-khalas`, `demo-stuffed`, `demo-dibs`, `demo-sadu`; summer harvest (interest only): `demo-rutab2`, `demo-rutab5`.

**What the visitor sees:** the product, its maker, pack size and price, then one main button: **Reserve for pickup** when a run accepts reservations, or **Register interest** when none does (or for next summer's harvest). Before tapping Reserve they see the total, the pickup city, the pickup place (or "Location not yet confirmed"), the date and the run's real status, with "Not a payment" and "Not a pickup confirmation". After reserving they get an 8-character reference and are told to find it in **My Box**, where they can cancel.

**The producer payoff (same demo):** tap **Producers**. The sample run "Liwa → Abu Dhabi" (fictional) shows the new order in Overview and in the Operations packing list. On the Intelligence tab, **Smart Rescue** compares the dedicated trip, the producer's existing journey (a fictional, entered option) and waiting, using only entered costs. Reaching the target never confirms delivery on its own: the producer reviews, customers reconfirm and the organiser approves.

**Pilot (shared database, TEST data):** in Pilot mode, go to Producers → Operations → Festival QR cards and pick a product. The card's link has the form `https://minte-sys.github.io/liwa365/?src=qr&mode=pilot#product=<product id>`. Phone A scans it and reserves; phone B (organiser, PIN) sees it under Operations → Packing list.

**New in v0.8 (17 Dec): "the box that makes the trip possible" (Demo only)**
1. Open https://minte-sys.github.io/liwa365/?src=qr&lang=en#product=demo-khalas
2. Under "Pickup city", choose **Liwa → Dubai** and tap **Reserve for pickup** (1 box of Khalas dates).
3. The receipt shows one optional suggestion: *This honey could make the trip possible*, as a Trip Receipt with two versions side by side: "Dates only: AED 45 · Dubai run at 79%" and "Dates + Sidr honey: AED 135 · Dubai run at 100%", plus the two makers whose routes meet at the Dubai pickup point. Both totals are shown **before** anything changes.
4. Tap **Add Sidr honey to my box** (or **Keep my dates only**, which is just as big). The same reference now holds both items, and the van moves to the gate: "Target reached. Awaiting producer review." It still says the pickup isn't confirmed until the organiser approves it, and that nothing is paid today.

The suggestion uses the same calculation as Smart Rescue, so the producer screen and the visitor screen agree. It only appears when one in-stock item from a different maker really closes the gap. It disappears once the run reaches its target, on Abu Dhabi (one item is not enough there), after "Keep my dates only", and always in Pilot mode, where reservations cannot be changed this way. The makers, numbers and van are fictional.

**Also new in v0.8: keep your reservation when you switch browser.** A link opened from Telegram, Instagram or WhatsApp opens in that app's own browser, which keeps its own My Box. After reserving, **Copy your reference** copies the 8-character code. **Copy private link for Safari or Chrome** copies a link that adds the reservation to My Box in the other browser, with the same right to reconfirm or cancel (the link holds the reservation's secret key, so the app tells people to keep it to themselves). In My Box, **Find my reservation** accepts either the reference (status and pickup card, view only) or the private link (full control). Each reservation in My Box now has a **pickup card**: where, when, what to collect, and whether it is confirmed yet. Before and after reserving, the app says: "Reserve now. No payment today. If the run goes ahead, you'll be asked to reconfirm."

**15 Dec real-phone checklist** (tick each one on a real phone; none of this has been tried on a real phone yet)
1. Phone A, private/incognito tab: scan the Pilot QR card. The product opens (not the home page), in Arabic. Tap "English" and it stays on the same product.
2. Without help, the tester can say the price, the pickup city and place (or that it is not confirmed yet), and that nothing is paid now.
3. Tap **Reserve for pickup**. A reference appears. Write it down.
4. My Box shows the same reference. "Find my reservation" finds it.
5. Phone B: Pilot → Producers → PIN → Operations: the item is in the packing list.
6. Phone A: Cancel in My Box. Phone B: reload; the order is gone from the packing list.
7. A product link with a wrong ID shows "This product is not available here" and nothing is reserved.
8. Read-aloud and the helper are optional: the steps above must work without them (`?assistant=off` to hide the helper).

## 1. Problem
Liwa family producers get a burst of customers during the festival season, then lose them. Reconnecting on WhatsApp is easy and free; the hard part is **delivery**: one box to one customer in Abu Dhabi or Dubai is rarely worth a 460–680 km round trip, and the produce visitors want most (fresh rutab) is harvested in **summer**, six months after the winter festival.

## 2. Evidence for the problem
- Distances from Liwa (approximate): Abu Dhabi ~230 km, Al Ain ~290 km, Dubai ~340 km.
- Season gap: Liwa International Festival runs 11 Dec 2026 – 2 Jan 2027; the Liwa Dates Festival (rutab) ran 14–23 July 2026 with 465+ farmers.
- **Still needed:** interviews with real producers about delivery costs and lost customers (planned for 15 Dec). Until then this is a reasoned hypothesis, not proven demand.

## 3. Who it is for
- **Producers:** Liwa and Al Dhafra family businesses (dates, dibs, honey, Sadu crafts).
- **Visitors:** festival guests living in Abu Dhabi, Al Ain, Dubai and other cities.
- **Organiser:** a producer or volunteer who runs the pilot (one PIN).

## 4. How it works
1. Visitor opens a run to their city, picks products from **several producers**, and reserves **anonymously** (no name, no phone). They get a code and can "Share reservation via WhatsApp" with the producer.
2. For summer products, the visitor makes a **non-binding pledge** instead.
3. The producer dashboard shows **break-even**: orders, contribution margin, trip cost, safety margin, no-shows, minimum viable orders, and a courier comparison.
4. The run moves through a lifecycle that needs the **producer's stock confirmation** and **customer reconfirmation** before approval.
5. Packing lists per producer; harvest planning for summer.

## 4b. The visitor experience (13 Dec redesign)
| Screen | What it does | Where the data comes from |
|---|---|---|
| **Discover** | "Tasted it in Liwa? Pick it up in your city." with the city choices right under it (v1.0; was "A little piece of Liwa, wherever you are."). How a shared run works, upcoming runs, the harvest season, the producers | Runs, producers and products from the data layer |
| **Runs: Unlock the Liwa Journey** | A van on an illustrated road from Liwa to the city. It moves as reservations cover the trip, then stops at a **gate**: reaching 100 % is not a delivery promise | `LF.analyseRun` progress; lifecycle status for the gate and city |
| **Build your Liwa Box** | An illustrated box fills as you choose products from several producers; shows items, distinct producers and the estimate | Product catalogue; total from `LF.orderFigures`; producers = distinct producer IDs |
| **Receipt** | Code, items, producers supported, *potential* value, the run's new progress, share and invite | The saved reservation and the recalculated run |
| **Harvest: From Palm to Home** | A palm through five seasons, today's calendar stage, your pledges with references | Calendar month (general, labelled as such); pledges |
| **My Box** | Your reservations and pledges, reconfirm or cancel, look up any reference | This phone's saved tokens; public status |

Producers use a separate console (header button) that leads with the decision: **is this run viable, and what has to happen before it can proceed?** Design rules: [docs/design-system.md](docs/design-system.md). Screenshots: [docs/screenshots/](docs/screenshots/).

## 4c. v0.5: from a calculator to a decision tool
| Feature | What it does | Honest limits |
|---|---|---|
| **Liwa Intelligence** (producer Overview + Intelligence tabs) | Ranks what is worth doing next: which runs are ready, which can be rescued, which cities ask for what, seasonal runs. Every card shows why, the assumptions and what is missing | Fixed, written rules ([docs/algorithms.md](docs/algorithms.md)); no AI |
| **Smart Rescue** | Compares a dedicated trip, an existing producer journey, a courier and waiting, with revenue, costs, fulfilment, safety margin and what is left. One tap switches; after reconfirmation a switch sends the run back to review and everyone reconfirms | Only options someone entered; courier needs addresses outside the app |
| **Fair Share** (private) | Splits the shared cost equally, by contribution, quantity, weight or a manual agreement; totals reconcile to the fils; negatives highlighted | No method is "fair" by default; producers agree |
| **What should Liwa bring to your city?** | Visitors register anonymous interest by city and category without a run; producers see totals and can propose a run | Interest is not a reservation |
| **Pack, Seal & Join** | After the reservation is really saved: the box is sealed with the reference and producer count, the van moves, the gate milestone explains approval is still needed | Skippable, reduced-motion safe |
| **Arabic, English, Hindi** (v0.6.0) | The site opens in Arabic (right to left); one tap on "English" switches it; `?lang=en` for reviewers. Ask Liwa and read-aloud also speak Hindi | Fixed wording, no machine translation; names stay as entered; parts of the producer analysis still English ([docs/languages.md](docs/languages.md)) |
| **Ask Liwa + Listen** (v0.5.1) | A rule-based helper answers from the app's own data (runs, prices, your reservation, harvest) and phones read pages aloud; optional voice typing | No AI service; never shows costs; easy off switch ([docs/assistant.md](docs/assistant.md)) |
| **Producer profiles, QR cards, Living Oasis** | Festival QR card → profile → save the producer; palms grow with real participation | Demo profiles are fictional; no update feed yet |

Fictional demo story (all numbers invented): Abu Dhabi has 6 reservations; a dedicated trip needs AED 413.6 but they contribute 285.3. Smart Rescue shows the producer's confirmed journey costs 80 and leaves 205.3 after fulfilment, so the run can go ahead if the producer switches, reviews and customers reconfirm.

## 5. Break-even engine
Uses contribution margin (price − unit cost − packaging − handling), not revenue. Worked example: trip cost AED 376, target with 10% safety margin AED 413.60; each order is AED 180 in sales and AED 73 contribution. With 10% cancelled **before** preparation, 6 orders (6 × 180 = AED 1,080 sales) give 394.20 expected contribution, not enough; 7 give 459.90, enough. For final approval the app uses the stricter case where no-shows happen **after** the food is prepared (their costs are still paid): minimum 8 orders. Full formulas: [docs/finance.md](docs/finance.md).

## 6. Run lifecycle
Collecting → Producer review → Customer reconfirmation → Approved → Scheduled → Completed, or Cancelled. Calendar files are marked **TENTATIVE** until a run is scheduled. Demo runs can never be scheduled. Every cancellation or cost change re-checks the run: an approved or scheduled run that no longer pays is moved back automatically, with a note.

## 7. Status of each part
| Status | What |
|---|---|
| **Implemented and tested** (automated tests, 10 Dec) | Demo mode with fictional data and banner; separate Pilot mode; anonymous reservations with codes; safe retry after a lost network response; one active reservation per run per phone; cancel and reconfirm from the same phone; harvest interest with duplicate blocking; break-even with two no-show scenarios, validation and negative-margin handling; courier comparison (only when a quote is entered); lifecycle gates with automatic re-check; packing list (submitted vs reconfirmed) and CSV; harvest ladder; pilot setup forms |
| **Implemented and tested on local PostgreSQL only** | Shared-database rules: hidden costs, writes only through functions, money rules and re-check in SQL with row locks, PIN lockout |
| **Implemented, not tested** | Real phones (layout tested in headless Chrome at 320–1280 px only); refresh between two real devices; screen readers |
| **Needs external configuration** | A Supabase project (owner creates it; steps in [docs/supabase-setup.md](docs/supabase-setup.md)); GitHub Pages switched on |
| **Needs a partnership** | A real producer's products, costs and go/no-go; real visitors |
| **Implemented and tested (v0.5, 13 Dec)** | Fulfilment options, Smart Rescue and switch rules, Fair Share, Intelligence, city wishes and proposed runs, Pack-Seal-Join, profiles, QR cards, Oasis, onboarding |
| **Planned** | Arabic interface, rate limiting, per-producer accounts, producer update feed |

See [docs/PLAN.md](docs/PLAN.md).

## 9. What is different from existing solutions
Most festival projects reconnect visitors and sellers on WhatsApp. Open Food Network aggregates multi-producer orders but does not decide whether a 460 km trip pays. Liwa365 combines **break-even-gated pooled runs, producer approval and winter-to-summer demand** for remote producers. Full matrix (including unverified names): [docs/existing-solutions.md](docs/existing-solutions.md).

## 10. Operations and responsibilities
Producers own stock, food safety, packing and payment at pickup; the app plans and counts. See [docs/operations.md](docs/operations.md).

## 11. Privacy and data
- No names, phone numbers or payments collected.
- Each reservation has a random device token; the shared database stores only its SHA-256 hash, which is unreadable via the API.
- In the shared database, producers' costs and the items in each reservation are hidden from public reads and need the organiser PIN.
- Demo data is fictional. Pilot data is only real details that producers agreed to share.
- Full wording for visitors, in Arabic and English: the in-app [Privacy and pilot terms](https://minte-sys.github.io/liwa365/#privacy) page (v1.0).

## 12. Architecture
Static HTML/CSS/JS on GitHub Pages; `js/finance.js` (pure money and lifecycle rules), `js/journey.js` (visitor presentation rules, no maths of its own), `js/art.js` (original SVG artwork), `js/data.js` (local or Supabase adapter), `js/app.js` (UI), `fonts/` (self-hosted OFL fonts), `data/demo.js`, `supabase/` (schema, seed example, tests). Diagrams: [docs/architecture.md](docs/architecture.md).

## 13. Shared database (optional)
Supabase free tier with column-level read rights and write-only-through-functions. **Template, not deployed.** Steps: [docs/supabase-setup.md](docs/supabase-setup.md). Never put the `service_role` key, a database password or a real organiser PIN in this repo; the PIN is set separately with `set_organiser_pin`. The current files were text-searched for keys on 10 Dec; the commit history has not been inspected.

## 14. Run it locally and deploy
```
python3 -m http.server 8000    # open http://localhost:8000
```
Deploy on GitHub Pages:
1. Put every file of this folder at the root of the `liwa365` repository (keep `.nojekyll`, `fonts/`, `js/`, `css/`, `data/`, `docs/`).
2. GitHub → Settings → Pages → Source "Deploy from a branch" → Branch `main`, folder `/ (root)` → Save.
3. Open https://minte-sys.github.io/liwa365/ after a minute. Share a run with `https://minte-sys.github.io/liwa365/#run=<run id>`.
Everything (fonts, artwork) is served from the repository; nothing is loaded from another site. Paths are relative, so it also works from a sub-folder.

## 15. Testing
Run on 13 Dec 2026 (Node 22, headless Chrome 158, PostgreSQL 16):
- `node --test tests/finance.test.js tests/journey.test.js tests/rescue.test.js` → 52 passed, 0 failed.
- `node tests/browser-acceptance.mjs` (original suite) → 29 passed, 0 failed, 1 not run (needs a real Supabase project).
- `node tests/redesign-acceptance.mjs` (journey, box, harvest, receipt, privacy, layout) → 27 passed, 0 failed.
- `node tests/v05-acceptance.mjs` (Intelligence, Smart Rescue, Fair Share, wishes, proposed runs, seal success and failure, reduced motion, profiles, QR decoding, Oasis, onboarding, privacy, 320–1280 px) → 32 passed, 0 failed.
- `node tests/assist-acceptance.mjs` (helper and audio) → 17 passed, 0 failed.
- `node tests/p0-acceptance.mjs` (v0.7 stall QR → product → one-item reservation → My Box → cancel, closed and missing runs, English and Arabic, plus the v0.7.1 UI checks and the v0.7.2 no-translate check; run 15 Dec) → 24 passed, 0 failed.
- `node tests/p0-two-device.mjs` (two browser profiles against the real `supabase/schema.sql` on LOCAL PostgreSQL 16 through `tests/pg-rest-shim.mjs`, a test-only stand-in for Supabase's REST API; not the real Supabase project; run 14 Dec) → 9 passed, 0 failed.
- `node tests/lang-acceptance.mjs` (Arabic default, English switch, Hindi helper, voices, privacy in three languages; run 14 Dec) → 17 passed, 0 failed.
- `supabase/test-schema.sql` on local PostgreSQL 16 → 85 passed, 0 failed (not a real Supabase project).
- **17 Dec, v1.0.0, all suites re-run:** see [docs/testing.md](docs/testing.md) §3l for the exact numbers (unit, nine browser suites including `tests/v10-acceptance.mjs`, the two-phone test and 85 SQL checks).
- **17 Dec, v0.8.1, all suites re-run:** `node --test tests/finance.test.js tests/journey.test.js tests/rescue.test.js tests/v08.test.js` → 64 passed; browser suites (original, redesign, v0.5, assist, languages, P0, `tests/v08-acceptance.mjs`, P0 two-device) → 180 passed, 0 failed, 1 not run (needs the real Supabase project).
Details: [docs/testing.md](docs/testing.md). Two-phone test plan: [docs/two-phone-test.md](docs/two-phone-test.md).

## 16. Limitations and sustainability
See [docs/limitations.md](docs/limitations.md) and [docs/sustainability.md](docs/sustainability.md).

## 17. AI tools used in building this
- **Claude (Anthropic)** helped write and test code and docs at my direction; I reviewed and committed everything myself.
- **ChatGPT** helped draft the Check-in 1 problem statement.
- The app itself uses **no AI**: the problem is arithmetic and coordination, and AI would not make it more trustworthy.

## 18. Licence
MIT (see [LICENSE](LICENSE)). Demo producers, products and prices are fictional. Fonts in `fonts/` are under the SIL Open Font License (licence files included). All illustrations are original SVG made for this project; none depicts a real producer or product.
