# Liwa365 — Liwa Runs

*One visit. A lasting connection.*

**A seasonal demand-aggregation and fulfilment-planning tool that helps Al Dhafra family producers decide when a delivery trip to a city is worth making.**

Liwa Festival visitors meet dates, honey and craft producers once a year, then go home two to four hours away. Liwa365 lets visitors reserve from several producers for a pooled **city run** (for example Liwa → Abu Dhabi) or pledge interest in next summer's fresh rutab. Producers see whether the run **covers its costs** before anyone is promised a delivery.

Tatweer Hackathon Edition 2 · Track 2: Community · solo builder · Al Dhafra, UAE

- **Try it:** https://minte-sys.github.io/liwa365/ (opens in **Demo** mode with fictional producers)
- **Status (13 Dec 2026):** working prototype with a redesigned visitor experience; 37 unit tests, 56 browser tests and 50 database checks passed when run on 13 Dec; 1 cross-device test not run. **No real producer or visitor has used it yet. The shared database is a tested template, not deployed.**

---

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
| **Discover** | "A little piece of Liwa, wherever you are." How a shared run works, upcoming runs, the harvest season, the producers | Runs, producers and products from the data layer |
| **Runs: Unlock the Liwa Journey** | A van on an illustrated road from Liwa to the city. It moves as reservations cover the trip, then stops at a **gate**: reaching 100 % is not a delivery promise | `LF.analyseRun` progress; lifecycle status for the gate and city |
| **Build your Liwa Box** | An illustrated box fills as you choose products from several producers; shows items, distinct producers and the estimate | Product catalogue; total from `LF.orderFigures`; producers = distinct producer IDs |
| **Receipt** | Code, items, producers supported, *potential* value, the run's new progress, share and invite | The saved reservation and the recalculated run |
| **Harvest: From Palm to Home** | A palm through five seasons, today's calendar stage, your pledges with references | Calendar month (general, labelled as such); pledges |
| **My Box** | Your reservations and pledges, reconfirm or cancel, look up any reference | This phone's saved tokens; public status |

Producers use a separate console (header button) that leads with the decision: **is this run viable, and what has to happen before it can proceed?** Design rules: [docs/design-system.md](docs/design-system.md). Screenshots: [docs/screenshots/](docs/screenshots/).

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
| **Planned** | Arabic interface, rate limiting, per-producer accounts |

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
- `node --test tests/finance.test.js tests/journey.test.js` → 37 passed, 0 failed.
- `node tests/browser-acceptance.mjs` (original suite, unchanged) → 29 passed, 0 failed, 1 not run (needs a real Supabase project).
- `node tests/redesign-acceptance.mjs` (journey, box, harvest, receipt, privacy, layout at 320–1280 px) → 27 passed, 0 failed.
- `supabase/test-schema.sql` on local PostgreSQL 16 → 50 passed, 0 failed (not a real Supabase project).
Details and the evaluation plan: [docs/testing.md](docs/testing.md).

## 16. Limitations and sustainability
See [docs/limitations.md](docs/limitations.md) and [docs/sustainability.md](docs/sustainability.md).

## 17. AI tools used in building this
- **Claude (Anthropic)** helped write and test code and docs at my direction; I reviewed and committed everything myself.
- **ChatGPT** helped draft the Check-in 1 problem statement.
- The app itself uses **no AI**: the problem is arithmetic and coordination, and AI would not make it more trustworthy.

## 18. Licence
MIT (see [LICENSE](LICENSE)). Demo producers, products and prices are fictional. Fonts in `fonts/` are under the SIL Open Font License (licence files included). All illustrations are original SVG made for this project; none depicts a real producer or product.
