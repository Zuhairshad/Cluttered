# Bug tracker

| ID | Area | Found by | Owner | Description | Status |
|---|---|---|---|---|---|
| B1 | card/collection | C1 review | C3 | Card + collection text renders #241B1D after D10; the reference card text is #1D1D1D. Use `var(--color-text-shell)` for card title/price, collection H1, sort, breadcrumb. | open |
| B2 | card (≤768) | C1 review (compare-layout @390, /collections/all-earrings vs /collections/earrings) | C3 | The reference card title/price are inset 12px (x 24, w 160); ours are x 12, w 181. Image box is 272 tall vs the reference's 269. | open |
| B3 | price.liquid | C1 code review | C3 | With `varies`, "From" shows selected_or_first_available_variant.price; it should be product.price_min. Wrong when the first available variant is not the cheapest. | open |
| B4 | preview tool | C1 | C1 | The preview's SORT_OPTIONS lacks Z-A and Date old-new (the real Shopify list has them). Preview-only. | fixed (C1) |
