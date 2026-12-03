# Decisions

- D1 (2026-11-28) Dev target is the LiquidJS preview (tools/preview), reused from the Sakooon project. Reason: no authorised Shopify dev store. The CLI tokens on this Mac belong to other brands. Integration tests that need a real store (checkout handoff, discount validation, native filters' real counts, predictive search ranking) are BLOCKED until the user provides a dev store.
- D2 Placeholder store name "Atelier" and generated abstract imagery (tools/make-catalogue.mjs). No reference assets go in theme/.
- D3 `main` = integration. Agents work in worktrees on stage1/* and merge, never rebase.
- D4 (tokens) The reference is Impulse 8.0.0 + custom CSS. We recreate its behaviour; no Impulse source is copied (licence).
- D5 Fonts: Bodoni Moda (bodoni_moda_n4) stands in for the reference's self-hosted "ReferenceBodoni". Its visual match is UNVERIFIED until type compares run. Body: Roboto Flex via Google Fonts behind a setting (default on), fallback roboto_n4. The `bodoni_moda_n4` handle in Shopify's font library is unverified offline; confirm on a real store.
- D6 Breakpoints follow the reference: ≤768 mobile, ≥769 desktop. This replaces the provisional 750/990 in COMPONENT_CONTRACTS.
- D7 `.page-width` is fluid with 30px gutters at every width (measured at 1920/1440/768/390).
- D8–D16 (2026-11-28) Phase 0 token rulings: see the table in DESIGN_SYSTEM.md. Principle: measured reference values win over global defaults.
- D17 (2026-11-28, USER) Scope is jewellery only: earrings, necklaces, rings, bracelets, anklets, charm jewellery. Excluded: sunglasses, phone/hair accessories, bag charms, tasbeeh, whoop charms, other accessories, gift-card product, REFERENCE Man/Kids/Luxe lines. Templates are generic, so there's no per-product or per-collection work: verify each template against a few representative jewellery examples.
- D18 Roboto Flex is self-hosted (theme/assets/roboto-flex-latin.woff2, OFL, latin subset with wght 300–700) instead of Google Fonts: no render-blocking third-party CSS, and theme check is clean. This replaces D5's Google Fonts loading.
- D19 (2026-12-03) Store name is "Cluttered" (replaces the D2 placeholder "Atelier"). On Shopify the logo text comes from the store name in Settings → Store details.
- D20 (2026-12-03) One footer on every page (the editorial footer, "show on: all"); the reference-style non-home footer is removed at the user's request for consistency.
- D21 (2026-12-03) Homepage/editorial column widened from the reference's 1112px to up to 1320px (--page-width-narrow 1400px, gutter clamp(24px, 3vw, 40px)); the footer follows the same column. User request.
- D22 (2026-12-03) Footer spans the full viewport (side padding clamp(24px, 4.5vw, 72px)) instead of following the content column. User request.
