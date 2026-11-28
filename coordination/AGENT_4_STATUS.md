# Agent 4 status

- Current task: visual compare against the reference (PDP + drawer + cart page), then fill the remaining UNVERIFIED reference gaps.
- Completed:
  - Phase 0 reference: `reference/notes/commerce.md` (main checkout).
  - PDP: `sections/main-product.liquid` (blocks: price, divider, variant picker, buy buttons, sales points, description, collapsible tabs with metafield fallback, share; mobile sticky ATC), `snippets/{product-gallery,variant-picker,product-form}.liquid`, `assets/product.{css,js}`, `templates/product.json`.
  - Quick view: `templates/product.quick-view.json` (`layout: false`). The contract is recorded in COMPONENT_CONTRACTS.md, and C3 has been told.
  - Recommendations + recently viewed: `sections/product-recommendations.liquid` (also on the cart template).
  - Cart drawer: `sections/cart-drawer.liquid` (overlay-group entry), `snippets/{cart-line-item,quantity-input}.liquid`, `assets/cart.{css,js}`.
  - Cart page: `sections/main-cart.liquid`, `templates/cart.json`.
- Files modified: the above, plus `locales/en.default*.json` (products.*, cart.*, sections.main_product/product_recommendations/cart_drawer/main_cart), `tools/preview/fixtures/commerce.json`, `tests/commerce-{pdp,cart}.mjs`, `tests/states/commerce-pdp.mjs`, `tests/layout-specs/product-pdp.json`.
- Dependencies: C2 header must render `[data-cart-toggle]` on the cart link and `[data-cart-count]` for the count. cart.js sets the text and `data-count`; C2 styles the dot. C3 quick view uses `?view=quick-view`.
- Outstanding issues:
  - The Buy it now button (`{{ form | payment_button }}`) renders nothing in the LiquidJS preview, so local PDP captures are 60px shorter below the ATC than the reference. Styled for Shopify, but UNVERIFIED there.
  - Checkout hand-off and discount validation are BLOCKED without a dev store. The discount field only submits GET /checkout?discount=CODE and never shows success itself.
  - The cart page "Popular picks" grid is not built (C2/C3 featured-collection section; the lead can add it to cart.json).
  - The a11y heading-order (moderate) finding on the PDP comes from the catalogue description's h3, not theme markup.
- Tests performed: `tests/commerce-pdp.mjs` (33 checks, 1440+390), `tests/commerce-cart.mjs` (41 checks: drawer at 1440+390, plus cart page), all passing. test-responsive 32/32 (PDP ×3, cart, 8 viewports). test-a11y: 0 serious/critical.
- Screenshot comparison results: pending (reference capture running at MIN_DELAY_MS=6000).
- Next task: compare numbers → fix → report to the lead; then the reference re-capture of the UNVERIFIED items.
