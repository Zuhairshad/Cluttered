# Agent 4 status

- Current task: PAUSED by the lead (2026-11-28) after Phase 0. No theme code has been written yet.
- Completed:
  - Phase 0 commerce reference investigation: `reference/notes/commerce.md` (main checkout). About 400 product-*/cart-* PNGs plus JSON are in `reference/{screenshots,components,interactions}`, and the raw `/products/<h>.js` shapes are in `reference/notes/commerce-data/`.
  - Findings summary sent to the lead. Quick-view contract agreed with C3: self-initialising `<product-info>` custom element, `data-pdp-only` hooks, and `product-form` args `product, variant, section_id, context, show_buy_now`. Product-form dispatches `cart:updated` {cart, source, sections} then `cart:open`.
- Files modified: this file only, in this branch. Reference files are written directly to the main checkout, as instructed.
- Dependencies: C3 `snippets/price.liquid` and `product-card` (378ec6f on stage1/discovery). The lead's QA tooling (515ab5d) and tokens (8502234) are on main but **not merged into this branch yet**.
- Outstanding issues:
  - reference.example returns HTTP 403 (bot protection) after heavy capture. Items still UNVERIFIED: accordion open frames and chevron, mobile swipe frames, post-select variant state, empty-drawer screenshot, ATC spinner, add-error state, gold-whoop-charms at mobile sizes. The full list is at the bottom of commerce.md.
  - Token discrepancies reported to the lead (not overridden): PDP/drawer titles are Roboto Flex 300 uppercase ~18.7px rather than Bodoni; buttons are 50px (checkout 42px); Buy it now and the cart-page checkout are #3E4857; PDP body is 12px/300.
- Tests performed: none yet.
- Screenshot comparison results: none yet.
- Next task (on resume):
  1. `git merge main` (never rebase) to pick up QA tooling, tokens, and C3's price/card if merged.
  2. Build `sections/main-product.liquid` + `snippets/product-form.liquid` + `snippets/product-gallery.liquid` + `assets/product-info.js` (variants, gallery slider, thumbs, zoom lightbox, accordions via `custom.*` metafields), the mobile sticky ATC section, and the recommendations section using C3's product-card.
  3. Build `sections/cart-drawer.liquid` (in `sections/overlay-group.json`) + `assets/cart.js` (cart:updated / cart:open, `[data-cart-count]`, line-key change.js, discount `<details>` → `/checkout?discount=`), then `sections/main-cart.liquid`.
  4. Tests in `tests/`, plus the screenshot compare loop per component on preview port 9403.
  5. Re-capture the UNVERIFIED items slowly once reference stops returning 403.
