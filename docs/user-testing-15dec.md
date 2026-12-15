# Liwa365 user test – 15 Dec 2026

Tatweer Hackathon Edition 2, Track 2 (Community), Milestone 3.

**Try it live:** https://minte-sys.github.io/liwa365/?lang=en

## What works today

Liwa365 is at v0.7.4. A visitor scans a QR card at a festival stall and it opens that exact product: who made it, the pack size, the price, the pickup city and place, the date and how close the run is to its target. They can reserve it for pickup in their own city on a shared "city run" (for now Liwa → Abu Dhabi). They get an 8-character reference, can find it again in My Box and can cancel it. On my side, I open the producer view with a PIN and see the reservations in the run's packing list.

Nothing is paid in the app. A reservation is not a payment, and no name or phone number is collected.

For this test I used Pilot mode, which runs on the shared database. The producers, products and pickup point in Pilot are test data, and the app labels them clearly ("TEST Producer A (not a real business)", "TEST pickup point (proposed, not real)").

## How I tested

On 15 Dec I sent a product link to two friends. I made each link from a Festival QR card in the producer view. They opened it on their own phones, did the steps on their own, then sent me screenshots and their feedback. I had the producer view open on my laptop at the same time.

What I asked them to do:
1. Open the link.
2. Reserve the item.
3. Find it in My Box.
4. Cancel it.
5. Tell me what could be better.

## Tester 1 – friend, remote

iPhone. The link opened inside Telegram's browser. 15 Dec, 13:02–13:03.

They opened the Khalas dates (1 kg, test) page. Before reserving it showed AED 45, to be paid to the producer on pickup and only if the run goes ahead. Pickup was in Abu Dhabi at the test pickup point, on Sat 16 Jan 2027 at 17:00, and the run was at 44% of its target. It also said "Not a payment" and "Not a pickup confirmation" ([screenshot](testing/liwa-t1-1-product-page.png)).

They tapped Reserve for pickup and got reference **CB669180**. The run went up from 44% to 48% ([screenshot](testing/liwa-t1-2-reference-CB669180.png)).

They opened My Box, found the reservation, tapped Cancel and confirmed with "Yes, cancel". My Box then showed it as cancelled ([screenshot](testing/liwa-t1-3-mybox-cancelled.png)).

There was also an older reservation on that phone (DB22859D) that had already been cancelled before the screenshots.

Their feedback: the voice chat could be better.

## Tester 2 – friend, remote

iPhone, Chrome. 15 Dec, 13:23–13:24.

They opened the Sidr honey (250 g, test) page, which showed AED 90. They reserved it and got reference **6E2076D2**, with the run at 50% ([screenshot](testing/liwa-t2-1-product-and-reference-6E2076D2.png)).

They found it in My Box, tapped Cancel, got the "Cancel this reservation?" question and cancelled it ([screenshot](testing/liwa-t2-2-mybox-cancel.png)).

There was also an older, already cancelled reservation on that phone (D77F8A19).

Their feedback: the voice chat could be better.

## What I saw on the producer side

This is the QR card for the honey, the card Tester 2's link came from ([screenshot](testing/liwa-org-1-qr-card-honey.png)).

At 13:17 the packing list had 4 Sidr honey reservations ([screenshot](testing/liwa-org-2-packing-honey-4-at-1317.png)). At 13:34 it had 5 ([screenshot](testing/liwa-org-3-packing-honey-5-at-1334.png)). That is Tester 2's reservation coming in. The other ones are earlier test reservations in the pilot database. The "reconfirmed" column stays at 0, because nothing gets prepared until buyers reconfirm.

## What I learned

- Both friends got through the main flow on their own, from the link to a reservation, then My Box, then cancelling. The run percentage updated live.
- Both said the voice chat could be better. The read-aloud uses the phone's built-in voices, which can sound robotic. **By 19 Dec** I will make the voice clearer and more natural and check it by ear on real iPhones in Arabic and English. It stays optional, because everything works without it.
- One friend opened the link inside Telegram. My Box is saved per browser, so if they open Liwa365 in Safari later, their reservation probably won't be listed. **By 19 Dec** I will add a "copy your reference" button on the reference screen and point people to "Look up a reference".

## Note on test data

The producers, products, prices, pickup point and run in Pilot are simulated test data. They are based on real Liwa products (Khalas dates, Sidr honey) and the real distance from Liwa to Abu Dhabi (about 230 km). No real producer has used Liwa365 yet. The reservations themselves were real: my friends made them in the shared pilot database on their own phones. No names, numbers or faces are included here.

## Screenshots

All in [`docs/testing/`](testing/):
- Tester 1: `liwa-t1-1-product-page.png`, `liwa-t1-2-reference-CB669180.png`, `liwa-t1-3-mybox-cancelled.png`
- Tester 2: `liwa-t2-1-product-and-reference-6E2076D2.png`, `liwa-t2-2-mybox-cancel.png`
- Producer side: `liwa-org-1-qr-card-honey.png`, `liwa-org-2-packing-honey-4-at-1317.png`, `liwa-org-3-packing-honey-5-at-1334.png`
