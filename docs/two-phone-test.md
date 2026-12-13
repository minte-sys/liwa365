# Two-phone test (15 Dec real-user check)

Needs: the shared Supabase pilot from `docs/supabase-setup.md`, two phones (A and B, ideally two different people), the laptop with the organiser PIN. Record each line in `docs/evidence-log.csv` with date, time, who, result and a screenshot name. Do not record names or phone numbers of testers without consent; "Tester 1", "Tester 2" is enough.

| # | Step | Expected | Pass? |
|---|---|---|---|
| 1 | A and B open the link, tap **Pilot** | Purple bar says "shared database" | |
| 2 | A scans the producer's QR card | The producer profile opens | |
| 3 | A opens a run, builds a box from 2 producers (if available), submits | Seal screen shows a reference and producer count; reference appears in My Box | |
| 4 | B opens the same run, pulls to refresh (or waits 60 s) | Reservation count and % increased by A's order | |
| 5 | B taps "What should Liwa bring?", picks a city without a run and a category, sends | Interest shown as "not a reservation"; appears in B's My Box | |
| 6 | Laptop: unlock producer view with the PIN | Costs, Smart Rescue, Fair Share, packing list appear; B's wish appears under "What visitors asked Liwa to bring" | |
| 7 | B's phone without PIN: open the producer view | Locked; no costs shown | |
| 8 | A cancels the reservation in My Box | Both phones show the count and % drop; returning visitors see "Progress went down" | |
| 9 | Laptop: try to move a run that does not cover its target to reconfirmation | Refused with the reason | |
| 10 | Ask each tester two questions: "What did you think the van meant?" and "Would you reserve like this after the festival?" | Write their words down verbatim | |

Pass criterion for the hackathon check-in: steps 3, 4, 6, 7 and 8 pass with two real people. Anything that fails is reported as it happened.
