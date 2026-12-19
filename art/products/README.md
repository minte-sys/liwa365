# Optional product artwork (art/products/)

Liwa365 ships with hand-drawn SVG product illustrations (`js/art-products.js`). They are original, small and work offline, but they are vector drawings, not photo-real paintings.

If you want a richer, painted look, you can make one image per product with an image tool, check it yourself, and drop it in this folder. The app shows the image over the SVG. If the file is missing or fails to load, the SVG stays.

The product page always keeps the caption "Illustration, not a photo of the product". Never use a photo of a real producer's goods unless that producer gave permission, and never present a generated image as a real product photo.

## How to switch an image on

1. Save the file here with the exact name below, for example `art/products/khalas.webp`.
2. Open `js/art-assets.js` and change the last line to list it:
   ```js
   window.LIWA_ART_ASSETS = { products: { dates: 'art/products/khalas.webp', honey: 'art/products/sidr-honey.webp' } };
   ```
3. Bump `?v=` in `index.html` and the `CACHE` name in `sw.js`, so phones fetch the new files.

## File specification (all products)

| Kind (key) | File name | Size | Background |
|---|---|---|---|
| dates | khalas.webp | 1200 × 900 px (4:3) | warm linen, edges fade to #F8F3E9 |
| stuffed | stuffed-dates.webp | 1200 × 900 | same |
| rutab | rutab.webp | 1200 × 900 | same |
| honey | sidr-honey.webp | 1200 × 900 | same |
| syrup | date-syrup.webp | 1200 × 900 | same |
| craft | sadu.webp | 1200 × 900 | same |
| gift | gift-box.webp | 1200 × 900 | same |

- WebP, quality 80, under 180 KB each. Keep the main object inside the central 70% (cards crop to the centre).
- No transparency needed (the frame is filled). If you make a transparent version too, use PNG 1600 × 1200 and keep it outside the app for now.
- Lighting for every image: late-afternoon golden-hour sun from the upper left, soft long shadow to the lower right, gentle warm bounce light, three-quarter view from about 30° above.
- Style for every image: premium Emirati editorial still life, painterly realism, fine natural texture, calm and uncluttered, colours from the app palette (deep palm green #214E3B, sand #E8D7B9, gold #C5A059, date brown #6B3A1E, linen #F8F3E9).
- Never: logos or brand names, people or hands, readable text, flags, fake labels from real companies, plastic packaging, AI-looking glossy CGI.

## Prompts (copy one into your image tool)

**khalas.webp**
Premium editorial still life of Emirati Khalas dates, about twenty plump amber-brown dates with soft natural wrinkles and a light sheen, piled on a round hand-woven palm-leaf (khoos) tray, on warm natural linen. Golden-hour sunlight from the upper left, soft long shadow to the lower right, shallow depth of field, painterly realism, calm uncluttered composition, palette of date brown, warm gold and sand, 4:3, no text, no logos, no people.

**stuffed-dates.webp**
Premium editorial still life of dates filled with whole blanched almonds, eight dates arranged in a loose circle on a small cream ceramic plate with a thin gold rim, a few loose almonds beside it, on warm linen. Golden-hour light from the upper left, long soft shadow, painterly realism, 4:3, no text, no logos, no people.

**rutab.webp**
Premium editorial still life of a hanging bunch of fresh rutab dates on their golden strands, the dates shading from yellow khalal at the top to soft translucent amber rutab at the tips, against a softly blurred palm-frond background. Golden-hour backlight from the upper left with warm rim light, painterly realism, 4:3, no text, no people.

**sidr-honey.webp**
Premium editorial still life of a clear glass jar of dark amber Sidr honey with light glowing through it, a plain kraft-paper label with no writing, a carved wooden honey dipper resting on a small saucer with a drip of honey, a few small sidr leaves, on warm linen. Golden-hour sunlight from the upper left, warm caustic light through the honey, painterly realism, 4:3, no readable text, no logos, no people.

**date-syrup.webp**
Premium editorial still life of a tall glass bottle of dark date syrup (dibs) with a cork stopper and a blank kraft tag tied with twine, a small brass spoon with a ribbon of syrup, two dates beside it, on warm linen. Golden-hour light from the upper left, deep glossy highlights, painterly realism, 4:3, no readable text, no logos, no people.

**sadu.webp**
Premium editorial still life of a folded hand-woven Emirati Sadu textile band in deep red, black, white and natural camel tones with traditional diamond and triangle rows, visible wool fibres and a short fringe, a small ball of red wool beside it, on warm linen. Golden-hour light from the upper left, soft shadow, textile detail, painterly realism, 4:3, no text, no people.

**gift-box.webp**
Premium editorial still life of a kraft-paper gift box with a deep green interior, lid resting beside it, gold-foil geometric border, a dark green ribbon and a round gold wax-style seal with no letters, a few dates and a small honey jar inside in paper cups, on warm linen. Golden-hour light from the upper left, soft long shadow, painterly realism, 4:3, no readable text, no logos, no people.
