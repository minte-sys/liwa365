# Changelog

## 1.3.1 (19 Dec 2026) · Stability fix: guided tour checks the real demo state
- The 60-second tour now checks the demo data before it starts. If this phone already has a Dubai reservation, or the Dubai trip is already at its estimated target, or the trip no longer takes reservations, it does not tell the "one more product unlocks the trip" story. It says why and offers "Restart demonstration" (two taps, erases only this phone's demo changes) or "Keep my demo and exit". Pilot data is never touched; the tour never opens in Pilot.
- Step 2 reserves through the same code as the Reserve button and moves on only when the reservation really exists (no fixed 900 ms wait). If it fails, the tour stays on step 2 with a clear note. Going back to step 2 after reserving shows "Next", so no second reservation is attempted.
- Steps 3 and 4 describe what is really on screen: if there is no missing piece or no second-family suggestion because the trip already reaches its target, they say so.
- Repeated tours and Escape handled; Arabic for every new line.
- `tests/v14-release-acceptance.mjs`: 6 new regression tests (existing Dubai reservation with the trip at 100%, trip at 100% from other visitors, two-tap restart, failed and successful reservation without fixed waits, Previous/repeat, never in Pilot). v14 is in `.github/workflows/tests.yml`.
- Cache version 1.3.1. No change to money rules, data or other features.

## 1.3.0 (19 Dec 2026) · Final release: simpler home page, Two families, journey at a glance, 60-second tour
Product polish for submission. No new money rule, no database change, nothing removed: features were re-ordered, folded or moved one tap deeper.

- **Positioning:** "A shared delivery network for Al Dhafra's family businesses, turning festival visitors into potential year-round customers." The three supporting lines now each have their own place (hero headline, folded "why" section, closing vision line) instead of competing at the top.
- **Home page** (`#p-discover`): hero keeps one main action (choose your city) with a one-line promise ("Reserve now and pay the producer at pickup…") and quiet text links; new **"From Liwa, with love"** product grid (illustration, maker · place, price, availability from the real runs: "Next trip to {city}: {date}" once a city is chosen, "On N open trips", "No trip open right now" or "Summer harvest · register interest"); the 4-step explainer became **3 steps** ("Not a shop. A shared journey.") with the honest benefits and limits folded underneath; the Living Oasis moved into a fold under the producers; harvest teaser "Come back for the summer harvest"; wish teaser moved lower; vision line at the end.
- **Trip Receipt:** "Two families. One journey." when the suggested product comes from a different family; after adding, "Products from two Liwa families can now travel together to {city}, subject to the producer's review and your reconfirmation." only if the run was below its target before (no unlock claim otherwise). Existing receipt wording kept.
- **Producer console:** new "This journey at a glance" card for the selected run (reservations and reconfirmed, what to prepare from the packing list, worth the trip with the exact gap or surplus, what is holding it back, one next step that opens the right tab). Revenue, product/packaging/handling, contribution, transport, safety margin and target are folded under "How this is worked out", with the no-show allowance and "none of this is income until customers have paid at pickup". An existing-journey saving line appears only when a journey was entered and is usable. The cross-run card is relabelled "Across all runs · next best action".
- **My Box:** the one next step stays on top; "View run" and "Cancel reservation" are folded under "More options" (cancel still asks twice and focus returns to it after "keep").
- **60-second tour** (Demo only; `#btnTour` on the home page or `#tour` link): six steps on the real screens (product → reserve Dubai → The Missing Piece → Two families → producer glance and Invisible Passenger → harvest and Time Capsule), Previous / Next / Exit and Escape, focus moves to the step title, no smooth scroll or animation with reduced motion, "Restart demonstration" asks twice before it erases demo changes. Never runs in Pilot; switching to Pilot closes it.
- Arabic for everything new, plus five producer-console lines that were still English in the "viable" state ("Viable on the current estimate", "Confirm stock and ask to reconfirm", …).
- New `tests/v14-release-acceptance.mjs` (added to the GitHub workflow).
- Cache version 1.3.0; README intro version fixed (it still said 1.0.2).

## 1.2.0 (19 Dec 2026) · Innovation: The Missing Piece, Invisible Passenger, Liwa Time Capsule, with/without my box, What if?
No change to how money is calculated: all three use the existing break-even engine (`js/finance.js`).

- **The Missing Piece** (`LF.missingPiece`): for a run that is short, searches single products (1–6) and pairs (1–3 each) from up to 12 of the cheapest in-stock products of that run, re-checks every candidate with `compareFulfilment`, keeps only minimal ones (removing any one item would miss the target), ranks by extra spend, then fewest items, then more makers taking part, and shows at most three (each with a different product set). Respects stock still free, 20 per product and 30 items per reservation. When added to an existing reservation it counts as the same order (one handling fee). Honest "no small addition closes the gap" state; hidden when the run is at its target or closed, and in the shared pilot without the organiser PIN. Preview shows the van's new position without changing anything. Run page box and both receipts (demo).
- **Invisible Passenger** (`LF.journeyCheck`): new journey fields (departure date, cool transport, "visitors may see one line"). Producer console card comparing A dedicated / B existing journey (incremental cost) / C courier / D wait, with cost difference, space used, gap, what blocks it, what is still to confirm and the next step. "The journey is no longer happening" (two taps) removes it and re-checks the run with a dedicated trip. Journey is blocked when the run has more orders than its space, when it leaves after the pickup date, or when fresh products need cool transport it does not have. Visitors see one neutral line only when the organiser allows it. SQL: `supabase/migration-v1.2-invisible-passenger.sql` (new private columns, `public_journey_hints()` returns run ids only); also in `schema.sql`.
- **Liwa Time Capsule**: optional private note when registering summer interest, or sealed on its own. Stored only in this browser (`liwa365_capsule_<mode>`), never uploaded; opens on 1 July 09:00 UAE or early on request; a clay-jar seal animation (off with reduced motion); calendar reminder with no note, reference or token; delete in two taps; at most five per browser.
- **With / without my box** (`LF.contribution`): My Box shows the run with and without one reservation; kinds made_it / already / closer / none, so a box is never credited for a trip that was already paid for. Only before the producer's decision, and not in the shared pilot without the PIN.
- **What if?** (`LF.simulate`): producer simulator on copies (extra similar orders 0–20, price −20% to +20%, cost per km, safety margin, fulfilment option), clamped inputs, "Simulation only", Reset; closed by default with the extra assumptions folded away.
- Arabic for everything new. Tests: `tests/v12.test.js` (16 unit), `tests/v13-innovation-acceptance.mjs` (21 browser), 6 new SQL checks; v13 added to the GitHub workflow.
- Cache version 1.2.0.

## 1.1.1 (19 Dec 2026) · Visual upgrade, part 2: desert hero, van and gate, skylines, Trip Receipt
Only artwork and animation changed. The van's position still comes only from the same journey numbers as before.

- New `js/scene.js`. Home hero: a Liwa date farm at golden hour with layered dunes and soft slip faces, a low sun and haze, irregular palms with leaflets, leaf-base texture and date bunches, a mud-brick house, a barasti fence and a water tank, a winding road with tyre tracks, and the Liwa365 van. Fronds sway gently, sand drifts, and the van's wheels turn and its dust trails.
- Journey route (run cards, run page, sealing screen, Trip Receipt):
  - Golden-hour dunes, a detailed palm grove at Liwa and a traditional gate with two towers and wooden doors.
  - When a run reaches its estimated target, the gate stays closed with a sign that reads "Awaiting producer review". It opens only when the run is approved.
  - The van now follows the road's direction. Its wheels turn with the distance covered and its body rides a little. Dust shows only while it moves. It moves from the previous position to the new one with smooth easing.
- Skylines for Dubai, Abu Dhabi, Al Ain (Jebel Hafeet and a fort) and Liwa (a large dune), with a soft fade-in. They are muted until the city is reached.
- Trip Receipt: two farm tracks with small palms merge into one road to one pickup pin. The second maker's track is dashed until you add the item; then it draws itself and two parcels travel to the pickup point.
- Reduced motion stops all of this and shows the final picture.
- Living Postcard (`js/postcard.js`): "Make a postcard" on the receipt draws a "From Liwa, with love." card with the golden-hour scene, the city, the products, the makers and the honest status ("not confirmed yet"). "Save picture" makes a PNG on the device. It never contains the reservation code, token, private link or any personal detail. Arabic version in Arabic mode.
- New `tests/v12-visual-acceptance.mjs` (15 tests, added to the GitHub workflow): unique ids, box tokens after fast taps and removals, non-blocking fly-in, sealing parts and the honest line, reduced motion, hero, the van's position, direction and wheel turn, gate closed at 100% with the sign, Trip Receipt tracks, skylines, postcard privacy and PNG, Arabic words in the drawings, no sideways scroll at 320 and 1440 px.

## 1.1.0 (19 Dec 2026) · Visual upgrade, part 1: product illustrations and the Liwa Box
Only artwork and animation changed. Money rules, reservations, the database and security are untouched.

**Product illustrations**
- New `js/art-products.js`: larger, richer still-life drawings for Khalas dates (on a woven palm-leaf tray), almond-stuffed dates, a hanging rutab bunch, Sidr honey (glass jar with dipper), date syrup (bottle, cork, kraft tag), a folded Sadu band and a gift box. Used on the product page and as thumbnails in run and producer lists. Labels painted on the drawings follow the site language.
- Optional image slots: `js/art-assets.js` + `art/products/README.md` (file names, sizes, lighting and ready-to-use image prompts). Empty by default; if an image is listed and fails, the drawing stays. The caption "Illustration, not a photo of the product" stays.

**Liwa Box**
- New `js/box.js`: a 2.5D kraft gift box (wall thickness, green interior, gold-foil mark and geometric band, divider, hinged lid, products in paper cups, ×N for quantities, one producer stamp per producer, "+N more" after six products).
- Adding a product: a copy of its picture flies on an arc into the box and settles. Removing: the item lifts out and the others slide to their new places. Safe for fast repeated taps; nothing waits for the animation.
- After a reservation is saved: the lid closes on its hinge, the ribbon wraps, the seal is pressed and the reference label appears (about 1.9 s). "Skip animation" and reduced-motion show the final picture at once. New line under it: "The sealed box means your reservation is saved. Nothing has been packed, paid for or sent."

## 1.0.3 (19 Dec 2026) · Pilot screens fully Arabic
- In Arabic, the shared pilot's clearly labelled TEST rows now read in Arabic and stay labelled as test data: "منتج تجريبي أ (ليس نشاطًا حقيقيًا)", "ليوا (تجريبي)", "تمر خلاص، 1 كغ (تجريبي)", "نقطة استلام تجريبية (مقترحة، ليست حقيقية)" and the other test products. Only these exact labels are translated; a real producer's own wording is shown as typed. English mode keeps the English labels. No database change.
- The "·" before the order-deadline date and before "summer" now stays between the two parts in Arabic (no line starting with "·").
- `tests/v11-l10n-acceptance.mjs` +1 test (16). Files load with `?v=1.0.3`.

## 1.0.2 (19 Dec 2026) · Arabic everywhere, Stay connected, clearer README
**Arabic localisation (priority 1)**
- The producer console (Overview, Intelligence, Finance, Operations, Harvest), pilot setup, form labels, validation and error messages, and the late run stages (ready for approval, scheduled, completed) are now in Arabic. About 230 more sentences, many as templates that fill in numbers and city names (`js/i18n-site.js`, `TPL`). The on-screen note that said parts stay in English is updated.
- Negative amounts read "‎-405.4 درهم" with the minus kept beside the number. English source fix: "an existing producer journey".
- New `tests/v11-l10n-acceptance.mjs`: in Arabic, walks every visitor screen and every producer tab in all seven run stages, in Demo and Pilot setup mode, and fails on any visible English outside a short allowlist (brand and technical names). It checks that each run really stays in the stage being checked (an earlier sweep did not, which hid 27 English sentences). Also: right-to-left, no sideways scroll, and switching Arabic → English → Arabic keeps the screen, city, open run and My Box.
- `docs/arabic-localisation-report.md`: what was found, what changed, what stays in Latin letters, what a native speaker must check.

**Stay connected (priority 2)**
- My Box shows **one next step** for each reservation, following the run: check the run before orders close → reconfirm → collect (or "ask the organiser" / "nothing to do now").
- **Remind me to check this run**: a calendar file for 18:00 UAE time on the day orders close, marked tentative, saying it is not a pickup. On the receipt, on the product page and in My Box.
- **Add pickup to my calendar**: only when the run is scheduled, you reconfirmed, and it has a real date, time and pickup point. Converted from UAE time; alert 2 hours before; what to collect and "pay on pickup".
- Calendar files are written in the language you are using and contain only the public run link: never the reference, the secret key or the private link. "Liwa365 sends no messages" is said wherever a reminder is offered.
- The old "Add tentative calendar entry" button on the receipt is replaced: a pickup date no longer goes into a calendar before the run is scheduled.
- New `js/journey.js` functions `followUp`, `checkRunReminder`, `pickupReminder`, `publicRunUrl`; `tests/v102.test.js` (6) checks the next steps and that the files are valid, in UAE time, and private.

**README (priority 9)**
- Rewritten in the order a reviewer reads it: one line, live link, demo video, problem, solution, 60-second walkthrough, Trip Receipt, changes since Milestone 3, real-user evidence (said / observed / inferred / changed / retested / not verified), comparison, economics, architecture, privacy, testing, limitations, next pilot, AI tools, licence. Version history moved here. The stale "interviews planned for 15 Dec" line is replaced by an honest "not yet interviewed".
- New blank form for a second test round: `docs/user-testing-round2.md`.
- Files load with `?v=1.0.2`; service worker cache `liwa365-v1.0.2`. No database change.

## 1.0.1 (18 Dec 2026) · Test run on GitHub, fresh files, Arabic headline
- The GitHub test workflow now replaces `config.js` with the blank template on GitHub's test computer before any test runs (never committed). Before, it used the repository's live `config.js`, so the browser tests ran against the live pilot database and 6 failed.
- Every app file in `index.html` is loaded with a version (`?v=1.0.1`), so after an upload a phone or browser can't mix new pages with old cached files (this is why the live Arabic page showed the English headline and the old layout). Service worker cache renamed to `liwa365-v1.0.1`.
- An English headline inside the Arabic page keeps its full stop at the end (no ".city"); on wide screens in Arabic the oasis drawing now sits on the left, behind the text's empty side.
- The redesign test suite now waits for the van animation and the receipt to finish instead of fixed pauses, so it is steady on GitHub's slower computers.
- README: "Changes since Milestone 3" section linking each change to what the 15 Dec testers showed.
- Tests: `tests/v10-acceptance.mjs` 15; all suites 64 unit + 197 browser passed, 0 failed, 1 not run; SQL unchanged.

## 1.0.0 (17 Dec 2026) · "Tasted it in Liwa? Pick it up in your city."
**Your three changes, first**
- **Homepage leads with the visitor's job.** New headline "Tasted it in Liwa? Pick it up in your city." (Arabic: "تذوّقته في ليوا؟ استلمه في مدينتك."), with the city choices directly under it. The oasis drawing stays behind the headline. The delivery model moved into "How a shared run works".
- **The Arabic demo looks finished.** In demo mode the fictional makers, products, places and pickup points have Arabic names (for example "مزرعة التمور أ (خيالية)", "عسل السدر، 250 غرام", "نقطة استلام البرشاء (خيالية)"), amounts read "45 درهم", and the drawn maker badges use Arabic letters. Real pilot data is still shown exactly as the producer typed it. The summer button only registers interest, so it now says so: "Register interest in summer rutab" / "سجّل اهتمامك برطب الصيف".
- **The Trip Receipt.** The demo suggestion now shows two versions of the same route side by side ("Dates only: AED 45 · Dubai run at 79%" and "Dates + Sidr honey: AED 135 · Dubai run at 100%"), the two makers as small cards whose routes meet at one Dubai pickup point, and after adding, the van waiting at the gate: "Target reached. Awaiting producer review." "Keep my dates only" is a full-size button, as clear as the add button. Everything is labelled Demo. Same numbers as before (`LF.tripMaker`).

**Pro polish**
- Faster and steadier first load: scripts deferred, language set before the first paint, no layout jump (Lighthouse mobile on a local copy: performance 95–96; accessibility, best practices and SEO 100).
- Loading, offline and error states: "Loading the latest runs…", a notice when the phone goes offline or comes back, and in Pilot a dated copy of the last loaded public run data, so runs and My Box still show without signal. Reserving, cancelling and reconfirming need internet.
- Installable app: `manifest.webmanifest`, icons, Apple tags and a small service worker (`sw.js`, network first, this site's own files only; it never stores database answers).
- Share preview for WhatsApp and social apps (`og-image.png`, title and description).
- Printable A6 stall card in Arabic and English with the product's QR code (Producers → Operations → Festival QR cards → "Print A6 card"); sample PDFs in `docs/print/`.
- Privacy and pilot terms page in Arabic and English (`#privacy`), matching what the app really stores.
- Organiser "Pilot numbers": counts straight from the data (reservations, active, reconfirmed, cancelled, items, harvest interests, city wishes, QR scans, link visits), a numbers CSV and a reservations CSV with no names or phone numbers. Demo numbers are labelled "do not quote these as real numbers". QR and link counts only show in the shared pilot after the PIN.
- **Ask Liwa has its own colours**: a dark "desert night" chat panel and button with the site's gold and ivory, so the helper is clearly separate from the page. Every text colour in it has a contrast of at least 7:1 (WCAG AA needs 4.5:1), in Arabic and English.
- GitHub Actions workflow (`.github/workflows/tests.yml`) runs the unit, SQL, browser and two-phone tests on every upload; README badge, demo GIF, diagram and "How to run".
- Tests: new `tests/v10-acceptance.mjs` (14) and 2 new two-phone tests; all suites 64 unit + 196 browser passed, 0 failed, 1 not run; SQL 85 passed. No database change.

## 0.8.1 (17 Dec 2026) · Order deadline, rutab reminder, photo-first product page
- **"Orders close in N days"** on every run card, on the run page and in the product page summary, with the date. Orders close 3 days before the run at 23:59 UAE time (or on a run's own `ordersClose` date), so producers have time to pick, pack and confirm stock. It turns amber in the last 3 days. After the deadline it says so; in this version the app and database still accept a reservation until the organiser closes the run, and the screen says the organiser decides whether late reservations count. No database change.
- **"Remind me when rutab is in season"** on summer products and after registering harvest interest. Liwa365 collects no phone numbers and sends no messages, so the reminder is saved on the visitor's own phone: **Add to my calendar (1 July)** downloads a calendar entry with an alert and the product link, and **Send myself a WhatsApp note** opens WhatsApp with a ready note. Neither creates an order or any data in Liwa365.
- **Product page leads with the product**: a large picture first, then four tiles: pack size, price, the named maker and place, and the pickup city with the date. The picture is the product's photo or the maker's profile photo when one is entered (https only), with a caption saying whose photo it is. Without one, the drawing is labelled "Illustration, not a photo of the product". Demo products have no photos.
- Arabic for all new wording. Tests: 3 new unit tests in `tests/v08.test.js` (12) and 4 new browser tests in `tests/v08-acceptance.mjs` (22). All suites: 64 unit + 180 browser passed, 0 failed, 1 not run.
- Not done: real producer photos (none yet), WhatsApp messages sent by the app, producer onboarding by WhatsApp.

## 0.8.0 (17 Dec 2026) · Keep your reservation, pickup card, and "the box that makes the trip possible"
What the 15 Dec testers and the judges' feedback pointed to, in the order we built it.

**1. Keep your reservation when you switch browser**
- The problem: a link opened from Telegram, Instagram or WhatsApp opens in that app's own browser. My Box is saved in that browser only, so after switching to Safari or Chrome the visitor could no longer see or cancel the reservation.
- After reserving (product page and run page), two buttons: **Copy your reference** (the 8-character code) and **Copy private link for Safari or Chrome**. Opening the private link in another browser adds the reservation to My Box there, with the same right to reconfirm or cancel. The secret part of the link is removed from the address bar right away.
- The private link holds the reservation's secret key (and its items, which the shared database keeps private). The app says plainly that anyone with the link can cancel it.
- In Telegram, Instagram, WhatsApp and other in-app browsers (detected where the app identifies itself), a notice explains this and the private-link button becomes the main button. If the app blocks copying, the link is shown selected so it can be copied by hand.
- My Box: "Look up a reference" is now **Find my reservation**. The reference shows the status and the pickup card and can be followed in My Box (view only). Pasting the private link instead gives full control in this browser.
- No database change: it uses the existing secret-key check in `cancel_reservation` and `reconfirm_reservation`.

**2. Clearer promise and a pickup card**
- Before and after reserving: "Reserve now. No payment today. If the run goes ahead, you'll be asked to reconfirm."
- Each reservation in My Box has a **pickup card**: where, when, what to collect (with the amount to pay on pickup), and "Confirmed?" in plain words (not yet → your turn to reconfirm → waiting for the organiser → yes, confirmed; or cancelled, nothing to pay). It turns green only when the run is scheduled and you reconfirmed.

**3. "The box that makes the trip possible" (Demo mode only)**
- After a reservation on a run that is still short, the receipt can show one optional suggestion: one in-stock item from a **different** Liwa maker that would bring the run to its estimated target. Example: 1 box of Khalas dates on the demo Dubai run (79%) → adding one Sidr honey from another maker reaches 100%.
- It uses the same calculation as Smart Rescue (`LF.tripMaker`, built on `compareFulfilment`), so the visitor and producer screens agree. It shows the run before and after, your total now and the new total, before anything changes. Nothing changes unless you tap **Add it to my box**; the reference stays the same.
- It is hidden when it does not apply: run no longer open, target already reached, no single item closes the gap (e.g. Abu Dhabi), item out of stock, after "No thanks", and always in Pilot mode (the pilot database cannot change a reservation this way).
- Labelled "Demo run". The text says the makers, numbers and van are fictional and that pickup isn't confirmed until the organiser approves it.

**4. Calmer read-aloud**
- Slower default pace in every language (Arabic 0.88, Hindi 0.9, English 0.92), and a **Reading speed** choice in Ask Liwa (Normal or Slower), saved on this phone.
- Long text is read sentence by sentence. Phones often cut off long speech, and the short pauses make it easier to follow. Still uses only the phone's own voices; not judged by ear on a real phone.

**Languages:** all new wording has Arabic (written with an AI assistant, not yet checked by a native speaker). Ask Liwa's speed labels also in Hindi.

**Tests (17 Dec):** new `tests/v08.test.js` (9) and `tests/v08-acceptance.mjs` (18); one new two-phone test in `tests/p0-two-device.mjs` (A reserves in a Telegram browser, B opens the private link and cancels in the real database code). One assist test changed on purpose: long answers are now spoken in several pieces. All suites: 61 unit + 176 browser tests passed, 0 failed, 1 not run (needs the real Supabase project).

**Not done / not tested:** real iPhones in the Telegram or Instagram browser (only simulated by user agent), the live Supabase project, a native-speaker check of the new Arabic, voices by ear.

## 0.7.4 (15 Dec 2026) · iPhone voices no longer robotic by choice
- Cause: iPhones list Apple's joke voices (Albert, Bubbles, Zarvox…) and old "Eloquence" voices (Eddy, Flo, Rocko, Grandpa…). In v0.7.3 the UK-English region bonus could rank an Eloquence voice such as Rocko (en-GB) above Samantha.
- These voices are now never chosen and never offered in the list. Ranking: Premium, then Enhanced, then natural/online/Google, then the standard voice for the language (Samantha, Daniel, Majed, Lekha…), then the rest.
- The "Reading voice" note explains how to download an Enhanced or Premium voice on iPhone. Some iOS versions (reported for iOS 18) do not give downloaded voices to websites; then the standard voice is used.
- Tests: one new language test (19 in `tests/lang-acceptance.mjs`).

## 0.7.3 (15 Dec 2026) · More native-sounding Arabic and Hindi read-aloud
- Read-aloud still uses only the device's built-in voices (free, no API key, nothing sent by Liwa365). Voices are now ranked: natural / neural / online voices first (Microsoft "Online (Natural)" in Edge, Google voices in Chrome, Apple premium/enhanced/Siri), then the region (Arabic: UAE, then Saudi and other Gulf, then others; Hindi: India). Robotic engines (eSpeak, compact) go last.
- Arabic reads slightly slower (rate 0.92) and Hindi 0.95, which sounds more natural.
- Ask Liwa has a "Reading voice" list for the chosen language, best first; the choice is saved per language on this phone. The note under it says quality depends on the voices installed and how to add better ones.
- Not verified by ear: headless tests use stand-in voice lists. A native speaker should listen on the real phones.
- Tests: one new language test (18 in `tests/lang-acceptance.mjs`).

## 0.7.2 (15 Dec 2026) · Stop the browser translating the Arabic page
- Cause of "English still there in Arabic": Chrome's own Translate was turning the Arabic page back into English ("find out", "Trips", "an experience / experimental"), and parts the app redrew stayed Arabic, so the page looked mixed. None of those English phrases are in the code.
- `index.html`: `<html translate="no" class="notranslate">` and `<meta name="google" content="notranslate">`. The site's own عربي / English switch is the way to change language.
- Arabic mode labels are now distinct: Demo = تجريبي, Pilot = مباشر (before: تجريبي / تجربة, which looked alike). Header labels never wrap or clip; on phones narrower than 340 px the header shows the logo without the word mark.
- "How Liwa365 works": the Approval step and the "What the journey shows" paragraph now have Arabic (they were the only untranslated interface text found by a scan of every visitor screen; producer data such as product names stays as entered). If Chrome Translate had run on the page, the language switch could not restore the text it had replaced; blocking Translate fixes that too.
- Tests: two new P0 checks (24 in `tests/p0-acceptance.mjs`).

## 0.7.1 (14 Dec 2026) · UI review fixes before the real-user test
From a review against Nielsen's heuristics, touch-target guidance, WCAG AA and Arabic right-to-left checks (390 px, Arabic and English). The reservation path (`placeReservation`, data layer, SQL) is unchanged.
- **Main action in reach**: on the product page a sticky bar shows the total and "Review & reserve" until the real "Reserve for pickup" button is on screen. Tapping it scrolls to the summary and focuses the button; it never reserves by itself.
- **Ask Liwa round button hidden on the product page** (it covered the run list); phones get extra bottom room on other screens so nothing stays under it.
- **Arabic mixed text**: English names, "AED" amounts and sizes inside Arabic sentences are wrapped in Unicode isolates, so they keep their order. The reference box placeholder reads right to left; typed codes stay left to right.
- **Cancel asks once** in My Box ("Cancel this reservation?" · "Yes, cancel" · "Keep it"), inside the page with no browser dialog; focus goes to "Keep it".
- **Pack** shows the size from the product name (e.g. "250 g"); packed weight is only a fallback.
- **Plain statuses**: "Taking reservations", "Almost enough orders to go ahead", "Waiting for buyers to reconfirm", "Approved by the organiser" (Arabic and Hindi helper wording updated too).
- "My Box" is used everywhere (no more "My reservations"). A closed run says "Nothing was reserved" and no longer suggests Retry.
- Header buttons (language, Demo/Pilot, Producers) are at least 44 × 44 px; My Box status lines no longer wrap into the buttons.
- Tests: `tests/p0-acceptance.mjs` now 22 (6 new UI checks; the pack-size expectation changed on purpose). Cancel tests in three suites now tap "Yes, cancel".
- Not done: native-speaker check of Arabic and Hindi; product names stay as the producer enters them (not translated).

## 0.7.0 (14 Dec 2026) · P0: stall QR → product → reservation
- **Product page** `#product=<id>`: product, maker, pack size, price and one main action: "Reserve for pickup" (when a run accepts reservations) or "Register interest" (no reservable run → city wish with the product preselected; summer product → harvest interest). Missing product: explanation and ways forward, nothing reserved.
- **Reserve one item**: choose the run if several, quantity 1–10; total, pickup city, pickup place or "Location not yet confirmed", date, run status and "not a payment / not a pickup confirmation" are shown before the button. Reference and the way back to My Box afterwards. "Add other products to the same run" opens that run's box with the item in it.
- One shared reservation path (`placeReservation` in `js/app.js`) for the box and the product page: same pending-key retry, same one-reservation-per-phone-per-run rule, same data layer and SQL. Closed runs are refused by the app and by the data layer.
- **QR cards are per product** ("Tasted it here? Get it again in your city."). Links carry `mode=pilot` when made in Pilot mode; `?mode=pilot|demo` opens that mode. QR visits are still counted per producer only.
- Language: product links keep `?lang=`; Arabic wording for the new screens.
- Tests: new `tests/p0-acceptance.mjs` (16) and `tests/p0-two-device.mjs` (9, local PostgreSQL via the test-only `tests/pg-rest-shim.mjs`). The v0.5 QR test now expects the product link (changed on purpose).
- Not done (P1, after the 15 Dec test): box animation on the product page, maker detail.

## 0.6.0 (14 Dec 2026) · Arabic website (default), English switch, Hindi in the helper
- The website opens in **Arabic, right to left**; one tap on "English" switches it, the choice is saved, and `?lang=en` in a link forces English (for judges). New `js/lang.js`, `js/i18n-site.js`.
- **Ask Liwa** answers in Arabic, English or Hindi from the same rules and live data (`js/assist-i18n.js`), with an عربي / EN / हिंदी switch; Arabic and Hindi keywords added.
- **Read-aloud** picks Arabic, Hindi or English voices and says when the phone has none; **voice typing** listens in the chosen language.
- Producer console: tabs, headings, labels and buttons in Arabic; detailed analysis sentences and pilot set-up stay English (noted on screen).
- Not changed: data, money engine, database, reservation logic. Arabic and Hindi not yet checked by a native speaker. See `docs/languages.md`.
- Tests: new `tests/lang-acceptance.mjs` (17). Existing browser suites now run with English selected.

## 0.5.1 (13 Dec 2026) · "Ask Liwa" helper and read-aloud
- Added `js/assist.js`: a rule-based helper (no AI service, no network calls) that answers from live public app data and this phone's own reservations, never costs; English answers, some Arabic keywords understood.
- Added Listen buttons (phone's built-in speech) on runs, producer stories, harvest stages, the seal screen and helper answers; optional voice typing after a consent notice.
- Off switches: `?assistant=off`, `?audio=off`, `window.LIWA_FEATURES`, or delete one script line. See `docs/assistant.md`.
- Tests: `tests/assist-acceptance.mjs` (17).

## 0.5.0 (13 Dec 2026) · "Next level": shared demand, Intelligence, Smart Rescue

### Added
- **Fulfilment options** in the single finance engine: dedicated trip, existing producer journey (only when confirmed), courier (only with a real quote). Old results are unchanged.
- **Smart Rescue**: side-by-side comparison of every entered option plus "wait", with revenue, variable costs, contribution, fulfilment cost, safety margin, what is left, cost per order and orders still needed; one-tap switch. A switch after reconfirmation sends the run back to producer review and resets reconfirmations.
- **Liwa Intelligence**: transparent rule-based recommendations with reasons, assumptions and missing information; next best action on the Overview tab.
- **Producer console tabs**: Overview, Intelligence, Finance, Operations, Harvest.
- **Fair Share** (private): equal, by contribution, by quantity, by weight, manual; totals always reconcile to the fils; negatives highlighted.
- **"What should Liwa bring to your city?"**: anonymous interest by city, category or product, quantity, window and optional price expectation; aggregated for producers; organisers can propose a run from it.
- **Pack, Seal & Join**: after a reservation is really saved, the box closes, a seal shows the producer count and reference, the van advances; the target milestone says approval and reconfirmation are still needed. Skippable and reduced-motion safe.
- **Producer profiles** (`#producer=<id>`), save producers on this phone, **Festival QR cards** (print or SVG download, vendored MIT QR library), aggregate visit counts only.
- **Living Oasis**: one palm per producer, growing with real participation; empty pilot handled; no real trees implied.
- **Guided onboarding** for an empty pilot with progress, inline errors and save-and-resume.
- Discover: supporting line, city selector with its run near the top, wish teaser, "how it works" behind an expander.
- Supabase v0.5: new columns and functions (`create_wish`, `log_visit`, `organiser_set_fulfilment`, `organiser_save_run/product/producer`), mode-aware `run_viability`; 35 new SQL checks.
- Tests: `tests/rescue.test.js` (15), `tests/v05-acceptance.mjs` (32). Docs: `docs/algorithms.md`, `docs/two-phone-test.md`, rewritten `docs/supabase-setup.md`.

### Changed
- Box shows one token per product with ×N labels and producer stamps; removing items no longer animates; sticky summary on mobile.
- References must be entered in full (8 characters).
- Harvest prices read "estimated AED X, confirmed at harvest". The harvest success message clears after withdrawing.
- Copy-link button next to share; proposed runs and fictional pickups are labelled; journey explains it shows financial progress, not a vehicle location, and tells returning visitors when progress went down.
- Supabase requests send new publishable keys only in the `apikey` header (legacy anon JWTs also as Bearer).

## 0.4.0 — 13 Dec 2026 (visitor experience redesign)
Same business rules, new experience. `js/finance.js`, `js/data.js`, `supabase/` and `data/demo.js` are unchanged.
### Added
- **Unlock the Liwa Journey.** Each run is an illustrated road from the Liwa oasis to the city. The van's position is the run's expected contribution ÷ break-even target from `LF.analyseRun` (or the shared database's public progress). At 100 % it stops at a locked gate: producer review, customer reconfirmation and scheduling move it on, and the city lights up only when scheduled. Honest states: collecting interest, approaching financial viability (75 %+), estimated target reached, awaiting producer review, awaiting customer reconfirmation, approved, scheduled, completed, cancelled. Invite via WhatsApp or the system share sheet, with a `#run=` link that opens that run.
- **Build your Liwa Box.** An illustrated box fills as you add products; live item count, **distinct producer count (by producer ID)**, estimate total (same `LF.orderFigures` as the producer side); products grouped by producer; steppers disabled when a run is closed.
- **From Palm to Home.** A palm illustrated through five seasons, a calendar-based "Now" marker (clearly labelled as general, not a farm report), tap-to-preview stages, and "Your harvest journeys" listing this phone's pledges with references.
- **Community participation receipt** after reserving: code, items, distinct producers, potential purchase value (stated as not income until completed), the run's new progress, WhatsApp share, invite, tentative calendar.
- **Discover** home page: headline, tagline, how a shared run works, upcoming runs, harvest teaser, producers as monograms (no photos), link to how it works.
- **My Box**: reservations with mini progress and a highlighted reconfirm prompt; look up any reservation or pledge by its 8-character reference (read-only).
- **Producer decision panel**: verdict, bullet bar to the target, "before it can proceed" from `LF.canTransition`, six KPIs. Producer console has its own dark header, separate from the visitor app.
- Design system (docs/design-system.md), self-hosted OFL fonts (Manrope, Playfair Display), original SVG artwork (js/art.js), new icon.
- `js/journey.js`: presentation rules only; no money maths of its own.
- Tests: 14 unit (tests/journey.test.js), 27 browser (tests/redesign-acceptance.mjs). 12 screenshots in docs/screenshots/.
### Changed
- Navigation: Discover · Runs · Harvest · My Box (bottom), producers in the header. All element IDs used by the logic and the original tests were kept.
- Producer percentage uses the same rounding as visitors (rounded down), so the two never disagree.
### Not changed
- Break-even maths, lifecycle gates, demo/pilot separation, anonymous tokens, database schema and access rules.

## 0.3.0 — 10 Dec 2026 (engineering audit fixes)
### Fixed
- An approved run could be scheduled after cancellations made it unviable. Scheduling now re-checks reconfirmed orders; every cancel, reconfirm or cost change re-checks the run and moves it back with a note.
- Missing analysis is never treated as viable.
- Harvest handling cost now applies only to orders expected to convert, not to all pledges.
- `validateProduct(null)` and other validators no longer throw; numeric inputs are checked.
- Missing courier quote no longer implies pooled delivery is cheaper.
- `finance.md` worked example corrected (6 × 180 = 1,080).
### Added
- Two no-show scenarios: cancelled before preparation (A) and no-show after preparation (B, used for approval and scheduling).
- Shared database: costs, trip inputs, reservation items and token hashes hidden from public reads; money rules and re-check enforced in SQL with row locks; PIN lockout; owner-only `set_organiser_pin`; no PIN in the seed file.
- Reservation and pledge recovery after a lost network response (ID and token saved before sending); one active reservation per run per phone; duplicate harvest-interest blocking; shared refresh.
- Packing list split into submitted vs reconfirmed; per-producer contribution table; 5-level harvest ladder.
- Tests: 23 unit, 30 browser (29 pass, 1 not run), 50 SQL checks.

## 0.2.0 — 9 Dec 2026 (Check-in 2 revision)
### Changed
- Repositioned as **seasonal demand aggregation and fulfilment planning**, keeping the original problem (producers lose festival customers) and community.
- Run viability now uses a **contribution-margin break-even** (unit cost, packaging, handling, trip cost, safety margin, no-shows) instead of a simple order threshold; courier comparison added; invalid and negative values handled.
- Runs follow a **lifecycle** with producer stock confirmation and customer reconfirmation; only reconfirmed orders count for approval.
- Reservations are **anonymous** (no name or phone); pledges are non-binding and withdrawable.
- "Confirm on WhatsApp" → **"Share reservation via WhatsApp"**; calendar entries **TENTATIVE** until scheduled.
- Harvest planning separates **interest** from a **planning estimate**.
- Demo and pilot data separated, with a visible mode bar.

### Added
- Supabase schema with RLS, RPC-only writes, hashed tokens, bcrypt organiser PIN; seed example; 23 SQL security checks.
- Packing list and CSV; pilot setup forms; reset demo.
- 15 unit tests, 22 browser tests (21 pass, 1 not run).
- Docs: finance, Supabase setup, operations, architecture, testing, limitations, sustainability, existing solutions, plan, evidence log.

## 0.1.0 — 9 Dec 2026 (first Check-in 2 draft)
- Single-page "Liwa Runs" prototype with threshold progress bars, pledges and WhatsApp confirmation.

---

## Archive: older README sections (moved here in 1.0.2)
Kept for the record. They describe earlier versions; the current description is in README.md.

#### What's new in v1.0.0
- New homepage that leads with the visitor's job: "Tasted it in Liwa? Pick it up in your city.", with the city choices right under it.
- The Trip Receipt (above).
- The Arabic demo is finished: fictional makers, products and pickup points have Arabic names in Arabic, and the summer button says what it does: "سجّل اهتمامك برطب الصيف" (register interest), not "reserve".
- Installable app (web manifest, icons) with offline viewing: the app opens without signal and shows the last loaded runs with a dated notice; reserving still needs internet.
- WhatsApp and social share preview (title, description and picture).
- Printable A6 stall card in Arabic and English with the product's QR code ([sample PDF](docs/print/liwa365-a6-card-demo-honey.pdf)).
- [Privacy and pilot terms](https://minte-sys.github.io/liwa365/#privacy) page in Arabic and English that matches what the app really stores.
- Organiser "Pilot numbers": real counts from the data and a reservations CSV with no names or phone numbers. Demo numbers are labelled "do not quote".
- Tests run automatically on GitHub on every upload (badge above). Lighthouse on a local copy: performance 95–96, accessibility 100, best practices 100, SEO 100.

### 0. Demo path: "I tasted this in Liwa. I want it again in my city." (v0.7)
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

### 4b. The visitor experience (13 Dec redesign)
| Screen | What it does | Where the data comes from |
|---|---|---|
| **Discover** | "Tasted it in Liwa? Pick it up in your city." with the city choices right under it (v1.0; was "A little piece of Liwa, wherever you are."). How a shared run works, upcoming runs, the harvest season, the producers | Runs, producers and products from the data layer |
| **Runs: Unlock the Liwa Journey** | A van on an illustrated road from Liwa to the city. It moves as reservations cover the trip, then stops at a **gate**: reaching 100 % is not a delivery promise | `LF.analyseRun` progress; lifecycle status for the gate and city |
| **Build your Liwa Box** | An illustrated box fills as you choose products from several producers; shows items, distinct producers and the estimate | Product catalogue; total from `LF.orderFigures`; producers = distinct producer IDs |
| **Receipt** | Code, items, producers supported, *potential* value, the run's new progress, share and invite | The saved reservation and the recalculated run |
| **Harvest: From Palm to Home** | A palm through five seasons, today's calendar stage, your pledges with references | Calendar month (general, labelled as such); pledges |
| **My Box** | Your reservations and pledges, reconfirm or cancel, look up any reference | This phone's saved tokens; public status |

Producers use a separate console (header button) that leads with the decision: **is this run viable, and what has to happen before it can proceed?** Design rules: [docs/design-system.md](docs/design-system.md). Screenshots: [docs/screenshots/](docs/screenshots/).

### 4c. v0.5: from a calculator to a decision tool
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

### 7. Status of each part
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

### Test runs listed in the README up to 1.0.1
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

