# Liwa365 v1.0.0 release kit

Everything below is ready to paste into GitHub. Nothing here is published automatically.

## 1. Repository description (About → the gear icon → Description)
```
Tasted it in Liwa? Pick it up in your city. Shared city runs for Al Dhafra family producers: reserve now, the trip only goes ahead when it covers its cost. Arabic + English.
```
Website (same box): `https://minte-sys.github.io/liwa365/`

## 2. Topics (same box → Topics, one at a time)
```
tatweer-hackathon  al-dhafra  liwa  uae  community  arabic  rtl  pwa  github-pages  supabase  vanilla-js  local-food  pre-order  break-even  family-business
```

## 3. Release (Releases → Draft a new release)
- **Choose a tag:** type `v1.0.0` → "Create new tag: v1.0.0 on publish". Target: `main`.
- **Release title:** `v1.0.0 · Tasted it in Liwa? Pick it up in your city.`
- **Description:** paste the text between the lines.

---
Liwa365 helps Al Dhafra family producers decide when a delivery trip to a city is worth making. Festival visitors reserve dates, honey and crafts for a shared city run. The run only goes ahead when reservations cover the real cost of the trip, the producer confirms stock and everyone reconfirms. No payment in the app, no names, no phone numbers.

**Try it:** https://minte-sys.github.io/liwa365/ (Arabic, tap "English" at the top) · Demo mode uses fictional producers and prices.

### Highlights
- **Trip Receipt (demo):** one box of dates leaves the Dubai run at 79%. Side by side: "Dates only: AED 45 · 79%" and "Dates + Sidr honey: AED 135 · 100%". Two makers, one pickup point. Add the honey and the van waits at the gate: "Target reached. Awaiting producer review." Or keep your dates only.
- **New homepage:** "Tasted it in Liwa? Pick it up in your city.", with the city choices right under it.
- **Finished Arabic demo:** Arabic names for the fictional makers, products and pickup points; the summer button now says "سجّل اهتمامك برطب الصيف" (register interest), because it does not reserve.
- **Works like an app:** add it to the home screen; it opens without signal and shows My Box and the last loaded runs.
- **For stalls:** a printable A6 card in Arabic and English with the product's QR code.
- **Honest numbers:** organiser counts come straight from the data, with a reservations CSV that has no personal details. Demo numbers are labelled as fictional.
- **Privacy and pilot terms** in Arabic and English, matching what the app stores.

### Tested
64 unit tests, 196 browser tests (headless Chrome) and 85 database checks passed on 17 Dec 2026; one browser test needs the real Supabase project and was not run. Two friends tested the live pilot on their iPhones on 15 Dec. No real producer has joined yet.

### Not in this release
Payments, delivery tracking, messages sent by the app, and real producer photos.

Full list: [CHANGELOG.md](CHANGELOG.md) · Tests: [docs/testing.md](docs/testing.md)
---

## 4. After uploading: check the test badge
1. Open the **Actions** tab. If GitHub asks, click "I understand my workflows, go ahead and enable them".
2. The "tests" workflow runs after each upload (it takes about 5–10 minutes). A green tick means every suite passed on GitHub's computers too; the badge at the top of the README then turns green.
3. If it fails, open the run and copy the red step's last lines; that is enough to fix it.
