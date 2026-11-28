# Mock catalogue (placeholder jewellery)

Our own placeholder data for Stage 1. It isn't taken from any real store.

- `products.csv`: 28 jewellery products in Shopify's product import format. Earrings, necklaces, rings (sizes 6/7/8), bracelets and sets; Gold/Silver colour variants; some sold out, some on sale. Import it in **Admin → Products → Import**.
- `collections.json`: collection handles and their products. Create these as manual collections (or automated by tag: every product carries its category tag, and the newest are tagged `new`): `earrings`, `necklaces`, `rings`, `bracelets`, `sets`, `new-arrivals`.
- Images: `../preview/data/images/` (generated abstract artwork, square packshots). Upload them to **Content → Files**, or host them and re-export with `IMAGE_BASE=<url> node tools/export-shopify-csv.mjs` to fill `Image Src`.

Regenerate everything with `npm run catalogue && node tools/export-shopify-csv.mjs`.
