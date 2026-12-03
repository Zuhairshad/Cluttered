# Cluttered: jewellery storefront theme (Shopify Online Store 2.0)

A native Shopify Liquid theme for a jewellery store, built section by section, with automated visual and functional QA.
**Stage 1** (this repo): a faithful layout and interaction recreation of a reference jewellery storefront, using placeholder assets and mock data.
**Stage 2** (not started): our own brand identity. See `docs/STAGE2_MIGRATION_PLAN.md`.

## Layout
```
theme/        the uploadable theme (Liquid, CSS, vanilla JS, JSON templates)
tools/        local preview server (LiquidJS) + mock catalogue generator + Shopify CSV export
tests/        Playwright tests: customer journey, PDP, cart, quick view, header, a11y, responsive, Lighthouse, screenshot/layout comparison
docs/         Theme Editor guide, Stage 2 plan, third-party licences
coordination/ design system, decisions, component contracts, bug tracker, QA status
```

## Run it locally
```bash
npm install --ignore-scripts
npm run catalogue          # regenerate the placeholder jewellery catalogue (28 products)
PORT=9400 npm run preview  # http://localhost:9400
```
No Shopify store is needed for the preview. Use `shopify theme dev --path theme --store <your-dev-store>` against a real store.

## Test
```bash
node tests/test-journey.mjs            # full shopper journey, desktop + mobile
node tests/commerce-pdp.mjs --base http://localhost:9400
node tests/commerce-cart.mjs --base http://localhost:9400
node tests/form-validation.mjs --base http://localhost:9400
node tests/account-flow.mjs --base http://localhost:9400   # register, sign in, account, addresses, log out (preview-simulated)
node tests/footer-consistency.mjs --base http://localhost:9400
node tests/test-a11y.mjs --base http://localhost:9400
node tests/test-responsive.mjs --base http://localhost:9400
node tests/lighthouse.mjs --base http://localhost:9400
npm run check                          # Shopify Theme Check
```

## Package and upload
```bash
npm run package   # → qa/theme.zip; upload in Admin → Online Store → Themes → Add theme → Upload zip file
```

## Mock data
`tools/mock-data/products.csv` is a Shopify product import file for the placeholder catalogue (jewellery only: earrings, necklaces, rings, bracelets, sets). See `tools/mock-data/README.md`.

## Notes
- Scope is jewellery only.
- Fonts: Bodoni Moda (Shopify font library) and a bundled Roboto Flex subset, both under the SIL Open Font License. See `docs/THIRD_PARTY.md`.
- The reference site's assets, copy and data aren't part of this repository.
