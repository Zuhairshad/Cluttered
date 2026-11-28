# Master plan — Stage 1 recreation of the reference.example storefront as a native OS 2.0 theme

Reference: https://reference.example/ (layout and interactions only: no REFERENCE assets, copy or logos in theme/).
Stage 2 (our branding) is gated on explicit user approval.

## Environment
- Repo: /Users/shad/jewelry-theme (`main` is the integration branch, owned by the lead).
- Worktrees: /Users/shad/jewelry-theme-wt/{homepage,discovery,commerce} on branches `stage1/homepage`, `stage1/discovery`, `stage1/commerce`.
- Git rules: commit on your own branch. Merge `main` into your branch to pick up changes (never rebase shared history). No Claude attribution lines go in commits.
- No Shopify store is authorised: the CLI tokens on this Mac belong to other brands, and REFERENCE's store is never a target. Dev target = the LiquidJS preview (`PORT=<yours> npm run preview`). Ports: lead 9400, C2 9401, C3 9402, C4 9403. To restart, run `lsof -ti tcp:<port> | xargs kill` on your own port only.
- Placeholder catalogue: `npm run catalogue` regenerates tools/preview/data (28 products, 6 collections, ring sizes, colour variants, sold-out and on-sale items).
- Shopify CLI `theme check` runs offline: `npm run check`.

## Phases
0. Reference investigation (all agents, in parallel). Output goes to reference/.
1. Foundation (lead): tokens, settings, layout, shared helpers and contracts. Done when DESIGN_SYSTEM.md has measured values.
2. Parallel implementation (C2/C3/C4) with the screenshot-compare loop per section.
3. Integration on main (lead merges), cross-review (C2→C3, C3→C4, C4→C2), and end-to-end journey tests.
4. Final QA: all viewports, theme check, Lighthouse, a11y, the package ZIP and the reports.

## Screenshot comparison workflow
tests/capture-reference.mjs → tests/capture-local.mjs → tests/compare-screenshots.mjs (pixelmatch + side-by-side + diff) and tests/compare-layout.mjs (bounding boxes of matched selectors). Output goes to qa/<area>/<viewport>/. Mask placeholder imagery and dynamic content. Report measured numbers only.

### Commands (run from your worktree root; the scripts resolve paths relative to their own repo, so reference/ in a worktree is that worktree's copy, and reference captures should be run from the MAIN checkout /Users/shad/jewelry-theme)
```bash
# 1. reference (from /Users/shad/jewelry-theme): full page, or one component with --selector
node tests/capture-reference.mjs --url https://reference.example/ --name home
node tests/capture-reference.mjs --url https://reference.example/ --name header --selector "header"
# 2. local (from your worktree, against your preview port). Set QA_DIR=/Users/shad/jewelry-theme/qa so compare finds both sides.
QA_DIR=/Users/shad/jewelry-theme/qa node tests/capture-local.mjs --base http://localhost:9401 --path / --name home
# 3. compare: diff overlay, side-by-side, similarity, ink similarity, geometry → qa/diff/<name>/summary.md
QA_DIR=/Users/shad/jewelry-theme/qa node tests/compare-screenshots.mjs --name home --mask-media
# 4. live component compare (bbox + computed styles) from a spec in tests/layout-specs/<name>.json
node tests/compare-layout.mjs --spec tests/layout-specs/header.json --base http://localhost:9401
```
Interaction states: pass `--states tests/states/<file>.mjs` exporting `[{ name, run: async (page, vp) => {}, selector?, only?: ['1440'], reset? }]`.
Set `MOTION=1` to capture with animations enabled (the default is reduced motion, for deterministic frames).
Report similarity AND ink similarity: an empty white page scores ~97% similarity but 0% ink similarity.
