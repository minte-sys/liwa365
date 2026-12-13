# Architecture

Static HTML, CSS and plain JavaScript on GitHub Pages. No build step. Two data modes behind one adapter.

```mermaid
flowchart LR
  V[Visitor phone] --> UI[index.html + js/app.js]
  P[Producer / organiser] --> UI
  UI --> F[js/finance.js\nbreak-even, lifecycle, harvest plan]
  UI --> D[js/data.js\nadapter]
  D -->|Demo mode| LD[(localStorage\nliwa365_demo_v2\nfixed demo data)]
  D -->|Pilot mode, no config| LP[(localStorage\nliwa365_pilot_v2)]
  D -->|Pilot mode + config.js| SB[(Supabase PostgreSQL\nRLS + RPC functions)]
  UI -.-> WA[WhatsApp share link]
  UI -.-> ICS[.ics calendar file\nTENTATIVE until scheduled]
```

## Run lifecycle
```mermaid
stateDiagram-v2
  [*] --> collecting
  collecting --> producer_review: organiser
  producer_review --> reconfirmation: break-even estimate (scenario A) + stock confirmed
  reconfirmation --> approved: reconfirmed orders reach break-even (scenario B)
  approved --> scheduled: still viable + fulfilment arranged (never in demo)
  approved --> reconfirmation: re-check fails (cancel or cost change)
  scheduled --> reconfirmation: re-check fails
  reconfirmation --> producer_review: estimate no longer viable
  scheduled --> completed
  collecting --> cancelled
  producer_review --> cancelled
  reconfirmation --> cancelled
  approved --> cancelled
  scheduled --> cancelled
```

## Data model
```mermaid
erDiagram
  PRODUCERS ||--o{ PRODUCTS : sells
  RUNS ||--o{ RESERVATIONS : collects
  RESERVATIONS ||--|{ RESERVATION_ITEMS : contains
  PRODUCTS ||--o{ RESERVATION_ITEMS : "ordered as"
  PRODUCTS ||--o{ PLEDGES : "summer interest"
  PRODUCERS { text id text name text place }
  PRODUCTS { text id text producer_id numeric price numeric unit_cost numeric packaging text season }
  RUNS { text id text city text pickup date run_date numeric one_way_km numeric cost_per_km text status }
  RESERVATIONS { uuid id text run_id text code text status text token_hash }
  RESERVATION_ITEMS { uuid reservation_id text product_id int qty }
  PLEDGES { uuid id text product_id text city int qty text status text token_hash }
```
No names or phone numbers are stored anywhere.

## What a visitor can read vs what needs the organiser PIN (shared database)
| Public (anon role) | Private (only via `organiser_data(pin)`) |
|---|---|
| producers: id, name, place | — |
| products: id, producer, name, price, season, active | unit cost, packaging cost |
| runs: id, city, pickup, date, time, status, status note | distance, cost per km, driver, packaging, handling, safety and no-show settings, courier quote |
| reservations: id, run, status, created | reservation items, code, token hash |
| pledges: id, city, product, qty, status | token hash |
| `public_run_progress()`: orders and progress % per run | full viability figures |

Writes go only through `SECURITY DEFINER` functions: `create_reservation`, `cancel_reservation`, `reconfirm_reservation`, `create_pledge`, `withdraw_pledge`, `set_run_status`, `organiser_data`. Execute rights on every other function are revoked. `set_run_status` locks the run row (`FOR UPDATE`) and re-computes viability in SQL; cancellations and cost changes call `revalidate_run`, which moves the run back if it no longer pays. `set_organiser_pin` can only be run by the database owner. 5 wrong PINs lock the PIN for 15 minutes.

## Key decisions
| Decision | Why |
|---|---|
| Money and lifecycle rules in `js/finance.js` as pure functions | Testable with Node; one source of truth |
| Demo and pilot data in separate stores, with a visible mode bar | Judges and testers never confuse example numbers with real ones |
| Supabase optional, behind the same adapter | App works today with zero setup; shared data when a pilot starts |
| Writes only through database functions | Anonymous visitors cannot edit other people's data |
| Money rules duplicated in SQL | The browser can be bypassed; the database must refuse an unviable approval itself |
| Costs hidden from public reads | Producers' margins are private business information |
| No payment, no names | Lower risk; producers already take cash or transfer at pickup |
| Calendar entries TENTATIVE until scheduled | A reservation is not a confirmed delivery |

## Visitor layer (added 13 Dec 2026)
`js/journey.js` turns `LF.analyseRun` results and run status into visitor states (journey position, gate, milestones), box summaries (distinct producers by ID, total via `LF.orderFigures`) and harvest calendar stages. It holds no money formulas of its own. `js/art.js` draws the SVG artwork from those values. Load order: config → demo data → finance → journey → art → data → app.

## v0.5 additions (13 Dec 2026)
- `js/intelligence.js` (`LI`): rule-based recommendations; reads `LF` only.
- `js/finance.js` gains fulfilment modes, `compareFulfilment`, `fulfilmentChange`, `fairShare`, `allocate`, `demandPlan`, `demandOpportunity`. Still the single money engine; SQL `run_viability` mirrors the mode logic.
- `js/vendor/qrcode.js`: qrcode-generator 1.4.4 (MIT, unmodified; licence in `js/vendor/`). `tests/vendor/jsQR.js` (Apache-2.0) is used by tests only, to decode the generated QR codes.
- Script order: config → data/demo → finance → journey → intelligence → vendor/qrcode → art → data → app.
- New deep link `#producer=<id>` (optionally `?src=qr`).
- Data: pledges table now holds two kinds, `harvest` (summer product) and `wish` (city × category or product, window, private price hint).
