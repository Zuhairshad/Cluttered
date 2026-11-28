# Agent 2 status

- Current task: homepage polish loop (all sections built). Waiting on C3's editorial card variant reaching main so I can delete the temporary .home-products overrides.
- Completed:
  - Phase 0 reference notes plus captures (reference/notes/homepage.md).
  - Shell (merged to main e21b26d): announcement bar, header (split menu, mega menu, centred 960px search bar + overlay, C3 search assets), menu drawer, editorial footer.
  - B5: footer-standard section (non-home pages) + footer-icons snippet; both footers have a "Show on" setting. B6: editorial footer height now exact (445/688).
  - Homepage sections: category-nav, hero-banner, category-grid (grid + row presets), featured-collection (mobile scroller with counter + arrows, home.js), collection-showcase, info-strip; templates/index.json in reference order.
  - Schema strings → t:sections.* for all 10 C2 sections; storefront strings under homepage.*.
  - Jewellery-only scope applied to the fixture and index.json.
- Files: sections/{announcement-bar,header,footer,footer-standard,category-nav,hero-banner,category-grid,featured-collection,collection-showcase,info-strip}.liquid; snippets/{header-menu-item,menu-drawer,footer-icons}.liquid; assets/{header.css,header.js,footer.css,home.css,home.js}; header-group.json, footer-group.json, templates/index.json; locales (homepage.*, sections.*); tools/preview/fixtures/menus.json; tests/layout-specs/{home-shell,footer-standard}.json; tests/states/home-shell.mjs.
- Dependencies / merge order: C3's search.css/search.js must be on main before (or with) this branch, otherwise theme check reports 2 MissingAsset errors in header.liquid. C3's product-card style 'editorial' is pending.
- Outstanding issues: the icon replacements were proposed to the lead (icons.liquid is the lead's file). Full-page geometry gate in compare-screenshots can't pair sections by index (the reference homepage is one section).
- Tests performed: theme check (0 offenses in C2 files apart from the pending C3 assets); compare-layout home-shell + footer-standard at 1440/768/390 (all non-y pairs match); per-section box checks against the reference; no horizontal overflow at 1440/768/390; search open/Escape/focus return; drawer open/close.
- Screenshot comparison results:
  - header-shell: 1440 98.45% / ink 24.96%; 768 96.00% / 7.77%; 390 91.96% / 6.55% (geometry 2/2)
  - home-footer: 1440 98.54% / 39.55%; 768 96.61% / 29.92%; 390 95.38% / 24.43% (geometry 2/2)
  - home (full page, masked media): 1440 97.92% / ink 44.75% (masked 63.41%); 768 95.60% / 32.01% (67.54%); 390 94.45% / 25.48%
- Next task: swap to C3's editorial cards → per-section clip compares (hero, category grid, new arrivals, showcase, row) → a11y pass (axe) on home → hand-off for cross-review.
