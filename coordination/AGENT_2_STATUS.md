# Agent 2 status

- Current task: the shell (announcement, header, mega menu, search bar, menu drawer, footer + newsletter) is MERGE-READY. Next up: the homepage sections.
- Completed:
  - Phase 0 reference investigation: reference/notes/homepage.md + homepage-* captures.
  - Shell: sections/announcement-bar.liquid, header.liquid, footer.liquid; snippets/header-menu-item.liquid, menu-drawer.liquid; assets/header.css, header.js, footer.css; header-group.json + footer-group.json entries; homepage.* storefront strings; preview menu fixture (main-menu with mega columns, category-nav, footer, customer-care, about).
- Contracts honoured: cart link `[data-cart-toggle]` + `<span data-cart-count>`; overlays use Theme.trapFocus/lockScroll, close on theme:escape, dispatch overlay:open (ids `menu-drawer`, `header-search`). The search form has `[data-predictive-search-input]` and `[data-predictive-search-results]` hooks for C3.
- Outstanding issues:
  - Schema labels are still plain English. They'll be converted to t: keys under sections.* when the homepage sections land (one locale pass).
  - The header icons come from the shared icons.liquid (bag vs the reference's basket, thinner stroke). That's the lead's call.
  - The footer is 3–4px taller than the reference (445 → 448 at 1440); not yet traced.
  - At 768 the reference's footer brand column is about 8px wider (min-content effect); not replicated.
- Tests performed: theme check (0 offenses in C2 files); compare-layout tests/layout-specs/home-shell.json at 1440/768/390 (all matched pairs within tolerance, apart from selectors visible on one side only and y offsets from the missing homepage body); visual check of the mega menu and drawer.
- Screenshot comparison results (geometry 2/2 at every viewport):
  - header-shell: 1440 98.45% / ink 24.96%; 768 96.00% / 7.77%; 390 91.96% / 6.55%
  - home-footer: 1440 98.54% / ink 39.55%; 768 96.61% / 29.92%; 390 95.38% / 24.43%
  - The low ink scores come from content: placeholder wordmark vs logo image, different labels, the shared icon set and the Bodoni Moda stand-in. Layout matches.
- Next task: homepage sections in reference order: category-nav, hero-banner, category-grid, featured-collection, collection-showcase, category-row, info-strip → templates/index.json → schema t: keys → compare loop.
