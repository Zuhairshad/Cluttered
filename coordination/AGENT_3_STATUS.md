# Agent 3 status

- Current task: main-collection filters (sidebar/drawer), then search + predictive search, then quick view.
- Completed:
  - Phase 0 discovery: reference/notes/discovery.md plus 124 screenshots (5 pages × 8 viewports, components, interactions) and raw data in reference/notes/discovery-data.
  - snippets/product-card.liquid, price.liquid, card-assets.liquid, pagination.liquid; assets/product-card.{css,js}; first cut of sections/main-collection.liquid, assets/collection.css, assets/facets.js (sort via Section Rendering API); templates/collection.json.
- Files modified: the above, plus the `discovery.*` locale keys, `sections.main_collection` schema locale keys, and the product-card section of COMPONENT_CONTRACTS.md.
- Dependencies: C4 cart-drawer listens to `cart:updated`/`cart:open`; C4 product-form for quick view.
- Outstanding issues:
  - Breakpoint: REFERENCE switches at 769px (2 → 4 columns, no 3-col step); we use the 750 token.
  - Fonts: REFERENCE uses Roboto Flex 300; tokens pending from the lead.
  - The sale state is UNVERIFIED on REFERENCE (nothing was on sale), so we follow Impulse defaults.
  - REFERENCE shows 80 per page; ours is capped at 48 (setting).
- Tests performed: theme check clean (23 files). Preview geometry at 1440 matches the reference: breadcrumb y+50, H1 y+76, sort 305×44 at x1105, first image 336×504 at x18, 2nd image x370. Mobile swipe updates the dots.
- Screenshot comparison results: pending (shared tooling).
- Next task: filters, search, predictive search, quick view.
