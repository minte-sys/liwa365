# Liwa365 design system: "Oasis editorial"

Liwa365 should feel like a warm, premium, culturally rooted local-food journal, not a grocery app. The visitor side is emotional and visual; the producer console is calm and analytical. Everything is plain HTML, CSS, JavaScript and inline SVG. No framework, no CDN, no paid assets.

## 1. Colour
| Token | HEX | Use |
|---|---|---|
| `--ivory` | #F8F3E9 | Page background |
| `--paper` | #FFFCF6 | Cards |
| `--palm` | #214E3B | Brand, primary buttons, progress on the road |
| `--date` | #A66B3D | Decoration only (bars, gate, illustrations): 3.96:1 on ivory, so never body text |
| `--date-ink` | #8A532A | Kickers, tagline, harvest button (5.67:1 on ivory) |
| `--gold` | #C5A059 | Ornaments, locked road, sun, active-tab marker. Never text |
| `--ink` | #242D26 | Main text (12.84:1 on ivory) |
| `--muted` | #555D52 | Secondary text (6.18:1 on ivory, 5.6:1 on tints) |
| `--red` | #9E2B20 | Errors, negative money only |
| `--demo` | #5B4A8A | Demo-mode bar only, so demo data is never mistaken for real data |

Status pills use tinted backgrounds with dark text, all 5.9:1 or higher (checked with the WCAG formula on 13 Dec 2026). Colour is never the only signal: every state also has words.

## 2. Type
- **Playfair Display 600** (headings, big numbers) and **Playfair Display italic** (the tagline only).
- **Manrope variable 200–800** (all interface text).
- Both are SIL Open Font License, self-hosted in `fonts/` (Latin and Latin Extended subsets, about 85 KB in total), `font-display: swap`. The licence files are in `fonts/`.
- Fallbacks: Georgia / Times New Roman for headings, the system UI font for text, and Noto Naskh Arabic / Noto Sans Arabic / Geeza Pro / Tahoma for Arabic text (the interface is English-only for now).
- Kickers: 12 px, 800 weight, uppercase, 0.12em tracking, date-ink. Body 16 px; nothing smaller than 12 px.

## 3. Shape, space, ornament
- Corners 6 px (4 px for inputs). Deliberately not pill-shaped cards.
- Lines instead of shadows: 1 px `--line` borders and editorial rules between steps and figures.
- One ornament: a repeat of the eight-pointed star (khatam) used as a divider, inside producer monograms and on the Liwa Box seal. Used sparingly.
- Layout: single column up to 760 px, two columns from 760 px, three from 1040 px. The run detail page becomes journey (sticky) + box side by side on desktop.

## 4. Illustration (js/art.js)
All artwork is original inline SVG, drawn in code, about 30 KB including the code that places it. Nothing is a photo; nothing depicts a real producer.
- **Date palm** builder reused everywhere (hero, route oasis, harvest palm, city silhouettes). It can carry flowers, green kimri, yellow khalal or brown rutab bunches.
- **Route**: oasis at Liwa, a road over the dunes, a gate at 80 % of the road, a generic city silhouette (towers for Abu Dhabi and Dubai, a ridge and palms for Al Ain, a dome for Sharjah, low buildings for Ruwais / Madinat Zayed). These are generic shapes, not landmarks.
- **Van** carrying kraft boxes, with a live percentage tag.
- **Liwa Box**: an open kraft box with a palm-green ribbon and a star seal; product illustrations drop into it.
- **Product drawings**: dates, rutab bunch, honey jar, date-syrup bottle, Sadu weave, gift box. The app picks one from the product name (`LJ.productKind`), with the gift box as a neutral fallback. The page says they are illustrations, not product photos.
- **Producer monograms**: initials on a palm-green tile with the star. Used instead of photos until a real producer supplies a photo and permission.
- **Line icons** (24 px, 1.8 stroke): discover, route, palm, box, share, store, back, calendar, check, lock.

## 5. Components
| Component | Where | Notes |
|---|---|---|
| Run card | Discover, Runs | Route, honest status pill, % of target, reservations count, next step, "Not a confirmed delivery", Build / Invite actions |
| Journey head | Run detail | Big route, four figures (% target, reservations, producer approval needed?, reconfirmation needed?), milestone chips, invite links |
| Liwa Box | Run detail | Box art, items / producers / estimate, products grouped by producer, steppers (44 px), total |
| Receipt | After reserving | Code, items, distinct producers, potential value (not income), run progress after your reservation, WhatsApp share, invite, tentative calendar file |
| Harvest timeline | Harvest | Season palm, 5 stages, "Now" marker by calendar, tap a stage to preview it |
| Decision panel | Producer console | Verdict, bullet bar to the 100 % marker, "before it can proceed", six KPIs |

## 6. Motion
- Van travels along the measured road over 0.9 s (ease-out) from where you last saw it, so a new reservation visibly moves it.
- Products drop into the box (0.45 s, staggered 60 ms).
- Receipt rises in (0.4 s). Bullet bar width transitions (0.5 s).
- `prefers-reduced-motion: reduce` turns every animation and transition off; the van is placed at once (covered by an automated test).
- No looping or background animation.

## 7. Voice
Short, plain, honest. Say "estimated target", "reservation request", "not a confirmed delivery", "potential purchase value". Never "sold", "earned", "guaranteed", "only 2 left" or countdowns.
