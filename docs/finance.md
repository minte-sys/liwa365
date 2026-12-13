# How the break-even engine works

Liwa365 only recommends a city run when the expected money covers the trip. It works with **contribution margin**, not revenue, because sales money is not profit. All figures are **planning estimates from the costs the producer enters. They are not guaranteed profit.**

Code: `js/finance.js` (browser) and `run_viability()` in `supabase/schema.sql` (shared database). Both use the same formulas, and both are tested with the example below.

## Terms
| Term | Meaning |
|---|---|
| Sales revenue | Σ quantity × selling price, if every order is collected |
| Variable costs | Σ quantity × (production cost + packaging) + handling per order |
| Contribution margin | Sales revenue − variable costs |
| Expected collected revenue | Sales revenue × (1 − no-show %) |
| Fixed trip cost | Round-trip km × vehicle cost per km + other fixed costs (if the producer already drives to that city: detour km × 2 × cost per km + other fixed) |
| Safety margin | Fixed trip cost × safety % |
| Break-even target | Fixed trip cost + safety margin |
| Net contribution after the trip | Expected contribution − fixed trip cost (before the producer's own time; not guaranteed profit) |

## Two no-show scenarios
A cancelled order and a no-show are not the same:

| Scenario | When it applies | Expected contribution |
|---|---|---|
| **A. Cancelled before preparation** | Before customers reconfirm. Orders that drop out are never packed, so their production, packaging and handling costs are avoided. | contribution × (1 − no-show %) |
| **B. No-show after preparation** (conservative) | After reconfirmation. Every reconfirmed order is packed, so its costs are paid even if nobody collects it. Unsold goods are assumed to have no resale value. | sales × (1 − no-show %) − variable costs |

- Moving a run to **customer reconfirmation** uses scenario A over all active orders.
- **Approval** and **scheduling** use scenario B over **reconfirmed orders only**, and are re-checked immediately before scheduling.
- The same rate is used in both scenarios for simplicity. A producer who knows unsold dates can be resold can treat scenario B as a worst case.

## Input validation
All inputs must be finite numbers in range (negative, `NaN`, `Infinity` and text are rejected). Product price > 0; production and packaging cost ≥ 0; distance 1–800 km; cost per km 0.05–10 AED; no-show 0–90 %; safety 0–100 %; quantity a whole number 1–20 per product and at most 30 items per reservation. `validateRun`, `validateProduct` and `validateItems` return error lists and never throw (also for `null`).

## Worked example (acceptance test in `tests/finance.test.js` and `supabase/test-schema.sql`)
Run to Abu Dhabi: 230 km one way, AED 0.60/km, other fixed AED 100, handling AED 2 per order, safety 10 %, no-show 10 %.
Each order: 2 × Khalas dates (price 45, production 20, packaging 3) + 1 × Sidr honey (price 90, production 55, packaging 4).

| Step | Calculation | Result |
|---|---|---|
| Revenue per order | 2 × 45 + 90 | **AED 180** |
| Variable costs per order | 2 × (20 + 3) + (55 + 4) + 2 | AED 107 |
| Contribution per order | 180 − 107 | **AED 73** |
| Expected per order, scenario A | 73 × 0.9 | **AED 65.70** |
| Expected per order, scenario B | 180 × 0.9 − 107 | **AED 55** |
| Fixed trip cost | 230 × 2 × 0.6 + 100 | **AED 376** |
| Safety margin | 376 × 10 % | AED 37.60 |
| Break-even target | 376 + 37.60 | **AED 413.60** |
| 6 orders, scenario A | 6 × 65.70 | AED 394.20: **not reached** (AED 19.40 short) |
| 7 orders, scenario A | 7 × 65.70 | AED 459.90: **reached** |
| Minimum similar orders, A | ceil(413.60 ÷ 65.70) | **7** |
| Minimum similar orders, B | ceil(413.60 ÷ 55) | **8** |
| Sales for 6 orders (reference only) | 6 × 180 | AED 1,080 |

So 6 orders worth AED 1,080 in sales do not cover the trip. 7 are enough to ask customers to reconfirm, but **8 reconfirmed orders** are needed before the run can be approved, because reconfirmed orders are prepared and a no-show then costs money.

## Courier comparison
The pooled trip cost is divided by the orders **expected to be collected** (orders × (1 − no-show %)), not by all reservations. Example: 8 orders → 7.2 collected → AED 376 ÷ 7.2 = AED 52.22 per collected order.
- Courier quote entered and cheaper → "consider the courier".
- Courier quote entered and dearer → "pooled trip is cheaper per collected order".
- **No courier quote → no comparison is made** and the app says so. It never claims pooled delivery is cheaper without a quote.

## Re-checking a run
The run is re-checked after every cancellation, reconfirmation, price or cost change:
- In **reconfirmation**: if scenario A no longer reaches the target → back to producer review.
- In **approved** or **scheduled**: if reconfirmed orders (scenario B) no longer reach the target → back to reconfirmation (if the estimate still works) or producer review.
In the browser this happens on every reload (`revalidateStage`); in the shared database it happens inside `cancel_reservation` and in triggers on cost and price changes.

## Per producer
The run-level result does **not** show whether each producer gains. The app lists sales and margin per producer **before** any share of the trip cost. Splitting the trip cost between producers is outside this MVP; producers must agree a split before approving a shared run.

## Harvest planning
Pledges are non-binding interest. The planning estimate multiplies interest by a conversion rate the producer chooses (default 40 %, an assumption). Handling costs apply only to the orders expected after conversion (`floor(pledges × conversion)`), not to every original pledge. The app shows five separate levels: interest → planning estimate → reconfirmed orders → approved runs → completed runs. Payment happens outside the app, so completed sales are not recorded.

## Not included
The producer's own labour beyond "other fixed", spoilage, card fees, partial resale of unsold goods, and the value of a trip made for other reasons.
