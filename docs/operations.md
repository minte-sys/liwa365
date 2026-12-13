# Operations: who does what on a Liwa Run

A run is a real trip with real food. The app plans it; people carry it out. This page states responsibilities so nobody assumes the app does more than it does.

| Area | Who is responsible | What the app does | What the app does not do |
|---|---|---|---|
| Products, prices, costs | Each producer | Shows them; checks margins | Set prices |
| Stock | Producer | Producer must tick "stock confirmed" before reconfirmation | Track inventory |
| Food safety and cool storage | Producer (licensed where required) | Reminds; adds packaging cost to the maths | Certify food safety |
| Packing | Producer or a paid local packer | Per-producer packing list and CSV | Pack |
| Transport | Producer who is already travelling, a hired local driver, or a courier | Compares pooled trip vs courier per order | Book or pay drivers |
| Pickup point | Organiser, agreed with producer | Shows the point and time once approved | Guarantee the venue |
| Customer reconfirmation | Customer | Asks them to reconfirm before approval; only reconfirmed orders count | Send SMS or reminders |
| Payment | Producer and customer, at pickup | Nothing (no online payment) | Take money |
| Cancellations | Customer (own phone) or organiser | Updates demand immediately | Refunds (nothing is prepaid) |
| Support and complaints | Producer, via their own WhatsApp | "Share reservation via WhatsApp" button | Run a helpdesk |

## Run lifecycle
`Collecting` → `Producer review` → `Customer reconfirmation` → `Approved` → `Scheduled` → `Completed` (or `Cancelled` at any point).
- Moving to reconfirmation needs estimated break-even **and** producer stock confirmation.
- Approval needs **reconfirmed** orders to reach break-even.
- Scheduling needs the run to **still** be viable on reconfirmed orders, fulfilment arranged, and is never allowed on demo data.
- **Re-check:** every cancellation, reconfirmation or cost/price change re-checks the run. An approved or scheduled run that no longer pays goes back to reconfirmation (or to producer review if even the estimate fails), with a note explaining why. In the shared database this happens inside the database, not only in the browser.

## When a Liwa Run is the wrong choice
- A courier is cheaper per order (the app says so).
- The producer is already going to the city: then only the detour is costed, and the run is usually viable with fewer orders.
- Fewer than the minimum viable orders after reconfirmation: cancel early and tell customers; nothing was paid.
