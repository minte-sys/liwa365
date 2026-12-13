# Liwa365 algorithms (v0.5)

All money logic lives in one engine, `js/finance.js` (`LF`), mirrored in SQL by `run_viability` in `supabase/schema.sql`. Liwa Intelligence (`js/intelligence.js`) only *reads* that engine; it never computes money itself. There is no AI or machine learning: every rule is written below, and every recommendation shows its reasons, assumptions and missing information.

## 1. Contribution and break-even (unchanged from v0.4)
- Contribution per item = price − production cost − packaging. Handling is a per-order cost.
- keep = 1 − no-show %.
- Scenario A (drop-outs cancel before preparation): expected contribution E = (sales − variable) × keep. Used to decide whether to ask customers to reconfirm.
- Scenario B (no-shows after preparation, conservative): E = sales × keep − variable. Used for approval and scheduling, on reconfirmed orders only.
- Target T = fulfilment cost × (1 + safety %). Break-even = at least one order, a positive margin, and E ≥ T.
- Visitors see only floor(E / T × 100) % and the reservation count.

## 2. Fulfilment options (new)
| Option | Fulfilment cost F | Available only when |
|---|---|---|
| Dedicated trip | one-way km × 2 × cost per km + other fixed | always |
| Existing producer journey | detour km × 2 × cost per km + journey extra (or other fixed if blank) | the producer confirmed the journey (`journeyConfirmed`) |
| Courier | courier quote × active orders (every order shipped: conservative) | a real quote > 0 was entered |

Journey capacity: if more orders than the entered capacity, the option is **blocked**. Courier always notes that addresses are shared with the producer directly (Liwa365 collects none), and adds a cool-transport note when perishable products (rutab, summer season) are in the orders.

## 3. Smart Rescue (`LF.compareFulfilment`)
For each option: expected revenue, variable costs, contribution before fulfilment, F, safety amount, left after fulfilment (E − F), fulfilment cost per collected order, more similar orders needed, constraints, missing info, viable (available, not blocked, break-even).

Advice:
1. Current option viable → `current_ok`, or `current_ok_better_exists` if another viable option leaves more after fulfilment.
2. Current not viable but another is → `switch` (best = the viable option leaving the most).
3. None viable and some options not entered → `missing_info`.
4. Otherwise → `wait` (with the orders still needed for the current option).

Worked example (the brief's illustration, `tests/rescue.test.js`): contribution before fulfilment AED 394.20; dedicated 376 leaves 18.20 (fails a 10% margin); journey 80 leaves 314.20; courier 150 leaves 244.20.

Switching (`LF.fulfilmentChange`): refused for options not entered or closed runs. Before reconfirmation: status unchanged. From reconfirmation, approved or scheduled: **material change** → back to producer review, all reconfirmations reset to submitted, stock and fulfilment confirmations cleared. Enforced again in SQL by `organiser_set_fulfilment`.

## 4. Fair Share (`LF.fairShare`), private
Shared cost S = F + active orders × handling × keep (scenario A). Per producer: expected revenue, variable cost, contribution (all × keep), allocated cost, remaining = contribution − allocated.

| Method | Weight |
|---|---|
| Equal | 1 per producer |
| By contribution | max(0, contribution) |
| By quantity | items |
| By weight | packed grams × qty; refused unless every product has a weight |
| Manual | agreed %; refused unless every producer has one and they total 100 % |

Rounding (`LF.allocate`): to the fils (0.01), largest remainder, so the allocations always total S exactly. Negative remaining rows are highlighted with a warning. No method is called fair; the UI asks producers to agree one before approval.

## 5. "What should Liwa bring?" demand (`LF.demandPlan`, `LF.demandOpportunity`)
- Wishes (kind `wish`) and harvest pledges are aggregated by city × category (product wishes take the product's category). Only status `interest` counts. Each row: people, boxes, windows (now / spring / summer / any), median price hint (private).
- Opportunity for a city: estimated boxes = boxes × conversion % (rounded down); estimated contribution = Σ estimated boxes × average catalogue margin (price − cost − packaging) of the producers offering that category − estimated orders × handling; compared with a **dedicated** trip target using the approximate distance from Liwa (Abu Dhabi 230, Al Ain 290, Dubai 340, Sharjah / Northern Emirates 370, Ruwais / Madinat Zayed 110 km). No-shows are not deducted here because the conversion rate is already a cautious assumption. A category nobody offers is listed as missing information.
- Interest never becomes a reservation automatically. A proposed run still needs real reservations, producer review, reconfirmation and approval.

## 6. Liwa Intelligence (`LI.recommend`)
Rules, in priority order (rank):
| Kind | Rank | When |
|---|---|---|
| Ready to schedule | 100 | approved and reconfirmed orders cover the target (B) |
| Ready for approval | 95 | in reconfirmation and reconfirmed orders cover the target (B) |
| Ready for review | 90 | collecting / review and estimate covers the target (A) |
| Better alternative available | 85 | current option short, Smart Rescue advice `switch` |
| Prices do not cover costs | 80 | average order loses money, or courier selected without a quote |
| Waiting for reconfirmations | 70 | in reconfirmation, not yet covered |
| Demand could support a run | 65 | city has wishes, no active run, estimated demand covers a dedicated trip |
| Close to the target | 60 | 3 or fewer similar orders needed |
| Seasonal opportunity | 50 | summer / rutab interest for a city |
| Developing demand | 45 | city wishes not yet enough |
| Compare other options | 40 | short, and no journey or courier entered |
| Keep collecting interest | 20 | otherwise |

The city overview shows runs, reservations and interest side by side; there is no single score. Conversion % is the producer's own assumption (default 40 %).

## 7. Living Oasis
Palm height = 36 + 70 × √(n / max n) px, where n = active reservations that include the producer's products + boxes of harvest interest for their products. It is an illustration of activity in this app; no trees are planted.

## 8. QR cards
QR codes are generated in the browser by the vendored MIT library `js/vendor/qrcode.js` (error correction M) and link to `…/?src=qr#producer=<id>`. In the shared pilot, opening that link adds 1 to a daily total for that producer and source (once per browser tab session). No personal data is stored.
