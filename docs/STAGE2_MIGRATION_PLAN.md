# Stage 2 branding migration plan (not started; needs user approval)

Stage 1 recreates the reference's layout and behaviour with placeholder assets. Stage 2 swaps in our own identity. The theme was built so that almost all of Stage 2 is **settings and content, not code**.

## 1. Inputs needed from the user
- Brand name, logo (SVG preferred; light and dark), favicon.
- Palette: accent (currently #420303), secondary button (#3E4857), text and backgrounds.
- Typefaces, if not Bodoni Moda + Roboto Flex. Any Shopify font-library font works via Theme settings; custom fonts need licensed WOFF2 files.
- Photography: hero (desktop + mobile), category tiles, editorial "chapter" images, product packshots (square on white, matching the reference style) and lifestyle shots.
- Copy: announcement messages, hero line, about/FAQ/contact/stores content, policies.
- Store data: real collections, products, metafields (material, care), menus, store locations.

## 2. Changes by layer
| Layer | Where | Effort |
|---|---|---|
| Colours, fonts, page width | Theme settings | Settings only |
| Logo, favicon, social links | Header / footer sections, Theme settings | Settings only |
| Homepage imagery and copy | templates/index.json via the editor | Settings only |
| Menus | Navigation (main-menu, footer-shop, customer-care, category bar) | Admin |
| Product data and metafields | Shopify admin (`custom.material`, `custom.care`) | Admin |
| Placeholder defaults in locales and schema | `theme/locales/*.json` (e.g. "Atelier") | Small code edit |
| Brand-specific layout changes (if any) | Owning section's CSS | Code, per approval |

## 3. Things to revisit consciously
- `--color-text-shell` vs `--color-text` (the reference uses two near-black inks): keep or merge.
- The "slate" secondary button exists because the reference uses it. Decide whether it belongs in our palette.
- The two-footer split (editorial on home, standard elsewhere) mirrors the reference. Decide whether to keep both.
- Recently viewed / popular picks collections on cart and 404.

## 4. Process
1. The user approves Stage 1 (comparison report + functional QA).
2. Branch `stage2/branding` from `main`; settings changes are committed as `config/settings_data.json` presets.
3. Re-run the full suite (journey, commerce, header, a11y, responsive, Lighthouse). The screenshot comparison against the reference stops being a pass criterion in Stage 2; it becomes a regression check against the Stage 1 baseline.
4. Push to the dev store as an unpublished theme for review. Publish only with explicit approval.
