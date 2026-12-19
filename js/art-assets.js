/*
 * Optional higher-quality product artwork (for example images made with an image tool and checked by you).
 * Leave the list empty to use the built-in SVG illustrations only (default: no extra downloads).
 * To use a file: put it in art/products/ and add a line, for example
 *   window.LIWA_ART_ASSETS = { products: { dates: 'art/products/khalas.webp', honey: 'art/products/sidr-honey.webp' } };
 * Kinds: dates, stuffed, rutab, honey, syrup, craft, gift. If a file is missing or fails, the SVG is shown instead.
 * The product page always says "Illustration, not a photo of the product".
 */
window.LIWA_ART_ASSETS = window.LIWA_ART_ASSETS || { products: {} };
