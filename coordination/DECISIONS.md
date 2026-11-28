# Decisions

- D1 (2026-11-28) Dev target is the LiquidJS preview (tools/preview), reused from the Sakooon project. Reason: no authorised Shopify dev store. The CLI tokens on this Mac belong to other brands. Integration tests that need a real store (checkout handoff, discount validation, native filters' real counts, predictive search ranking) are BLOCKED until the user provides a dev store.
- D2 Placeholder store name "Atelier" and generated abstract imagery (tools/make-catalogue.mjs). No reference assets go in theme/.
- D3 `main` = integration. Agents work in worktrees on stage1/* and merge, never rebase.
