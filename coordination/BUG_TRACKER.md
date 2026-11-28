# Bug tracker

| ID | Area | Found by | Owner | Description | Status |
|---|---|---|---|---|---|
| B1 | card/collection | C1 review | C3 | Card + collection text renders #241B1D after D10; the reference card text is #1D1D1D. Use `var(--color-text-shell)` for card title/price, collection H1, sort, breadcrumb. | open |
| B2 | card (≤768) | C1 review (compare-layout @390, /collections/all-earrings vs /collections/earrings) | C3 | The reference card title/price are inset 12px (x 24, w 160); ours are x 12, w 181. Image box is 272 tall vs the reference's 269. | open |
| B3 | price.liquid | C1 code review | C3 | With `varies`, "From" shows selected_or_first_available_variant.price; it should be product.price_min. Wrong when the first available variant is not the cheapest. | open |
| B4 | preview tool | C1 | C1 | The preview's SORT_OPTIONS lacks Z-A and Date old-new (the real Shopify list has them). Preview-only. | fixed (C1) |
| B5 | footer | C1 review | C2 | The reference has TWO footers. The homepage uses the custom editorial footer (`.nh-footer`, implemented by C2 and matching). Every other page (about, faqs, contact, stores, blog, collections, PDP) uses the standard Impulse-style footer: white bg with a top border; left column "Get first access" + text + email input with a bottom border only and an envelope icon button, plus social icons; right column customer-care links; then 6 link-list columns; copyright bottom right. Captures: reference/screenshots/desktop/page-about-1440.png, page-faq-1440.png. The standard footer must show on all non-index templates, and the editorial footer on index only. | open |
| B6 | footer | C1 review | C2 | Editorial footer is 3px taller at 1440 (445 vs 448) and 4px at 390 (688 vs 692), per home-shell.json. | open |
| B7 | contact (≤768) | C1 | C1 | The SEND button is 78px wide vs the reference's 90px at 390 with identical computed font/padding/letter-spacing. Likely a mobile min-width or font difference in the reference CSS. Minor. | open |
