# Final QA: Stage 1 (status 2026-11-28)

All numbers are measured on the local LiquidJS preview (`npm run preview`, port 9400) at the commit noted in git. Nothing here was measured on a real Shopify store yet. The dev store `yyv1d1-qi` exists, but CLI login is pending (the user parked it).

## Verified
| Check | Result | How |
|---|---|---|
| Shopify Theme Check | **0 errors, 0 warnings** | `shopify theme check --path theme` |
| Customer journey, desktop + mobile | **pass**: home → mega menu / drawer → collection → sort → quick view → predictive search → PDP → variant → add to cart → drawer qty → cart page → checkout control | `tests/test-journey.mjs` |
| PDP suite | pass (33 checks) | `tests/commerce-pdp.mjs` (C4) |
| Cart suite | pass (41 checks) | `tests/commerce-cart.mjs` (C4) |
| Quick view + gallery zoom (keyboard, reduced motion) | pass | `tests/commerce-quickview-zoom.mjs` (C4) |
| Header / mega menu / drawer | 8/8 | `tests/home-header.mjs` (C2) |
| Independent drawer accessibility probe (C1) | pass at 1440/390: dialog role + aria-modal + label, focus in, Tab trap, scroll lock, Escape, focus return | session probe |
| Accessibility (axe), 14 templates × 1440/390 | **0 serious/critical**. Moderate: PDP heading-order from catalogue description h3 (content) | `tests/test-a11y.mjs` |
| Responsive, 16 templates × 8 viewports | 128/128 (2026-11-30) | `tests/test-responsive.mjs` |
| Lighthouse (preview, mobile / desktop perf), 2026-11-30 | home 96/100 · collections list 98/100 · PDPs 97/100 · cart 95/100 · search 96/100 · about 98/100 · article 98/100 · collection 88–96 mobile across repeated runs (local noise ±4; one deferral experiment was not better, so it was reverted) / 100 desktop. a11y 98–100, SEO 100, CLS ≤0.002, TBT 0ms | `tests/lighthouse.mjs` → `qa/lighthouse/summary.md` |
| Package | `qa/theme.zip` (175 KB): assets, blocks, config, layout, locales, sections, snippets, templates only; no reference assets | `npm run package` |

## Cross-browser (2026-11-30)
| Engine | Suites (journey, PDP, cart, quick view + zoom, header) | Responsive (15 templates × 8 viewports) | a11y (15 × 1440/390) |
|---|---|---|---|
| Chromium | all pass | 128/128 (16 templates) | 0 serious/critical |
| WebKit (Safari engine, incl. iPhone emulation) | all pass, after fixing B14 (Escape in Safari) | 120/120 | 0 serious/critical |
| Firefox | NOT RUN: Playwright's Firefox build fails to launch on this macOS ("Could not find profile folder") after a reinstall and quarantine removal. Test on a real Firefox, or in CI. | — | — |
Real devices (iPhone Safari, Android Chrome) are not tested. Run `BROWSER=webkit|firefox node tests/<suite>.mjs`.

## Visual fidelity
`tests/build-report.mjs` → `qa/report/index.html`: 13 templates × 1440/390, reference left / ours right, with pixel diff overlays.
Reference captures taken at 2× DPR are scaled to CSS pixels before comparing (an earlier run compared 2× vs 1× at 390 and was invalid; corrected).
Similarity (image areas masked) is 90.5–98.6% (1440: 91.3–98.6%, 390: 90.5–96.9%). Ink similarity (non-background pixels only, much stricter) is 2–66%, and it's dominated by content differences by design (product names, copy, photography, catalogue size: 28 placeholder products vs 532, so collections and search are much shorter).
Best static pages at 1440 (measured before the Stores page was removed): 404 98.4%, PDP 98.3%, contact 98.2%, blog 97.7%, home 97.6%.
Structural fidelity is checked with live `compare-layout` specs (bounding boxes + computed type/spacing/colour per component):
- **Pixel-exact boxes or within 1–4px:** 404 (390 fully, 1440 except a 4px card-title offset), FAQ, contact, header and both footers, PDP gallery and meta, cart drawer, card/collection (47/48 rows across 8 viewports).
- **Known, documented gaps:** search page (C2R1–R7 assigned to C3); mobile SEND button 12px narrower (B7); PDP at exactly 390 (the reference shrinks its main image only at that width, so not replicated).

Against the 98% target: full-page masked similarity reaches 98.2–98.6% on 404, PDP and contact at 1440, and 97.6–97.7% on home and blog. Per-region similarity (e.g. header only) has not been measured separately. Component geometry from compare-layout is the stronger structural evidence. Full-page figures on collections/search are lower because content and catalogue size differ.

## Not verifiable without the dev store (BLOCKED, then UNVERIFIED)
- Shopify-rendered "Buy it now" (dynamic checkout), checkout handoff, discount-code validation.
- Real Search & Discovery filter values/counts and predictive search ranking.
- `font_url` / `preload_tag` output and font-library handle `bodoni_moda_n4` (confirm on store).
- Customer accounts, gift card, password page with real objects.
- Lighthouse on Shopify's CDN (the preview has no compression or HTTP/2).

## Open items
See `BUG_TRACKER.md`. All Stage 1 items are closed except B13 (optional dedupe). The user approved the visual match on 2026-11-30.

## Reference behaviours deliberately not copied
- The FAQ accordion on the reference does not open on mobile (no response to tap or click at 390 in repeated runs). Ours opens with the reference's desktop timing.
- The reference shrinks its PDP main image only at exactly 390×844. Ours stays full-width 2:3.
- Hero: +150px (user request, 2026-12-03), as an "Extra height" setting; 0 restores the reference.
- About page: our own design at the user's request (2026-12-03): manifesto with inline image chips, index list with cursor-follow image, process strip, statement. No longer compared with the reference. Lighthouse 98 mobile / 100 desktop, CLS 0.001, a11y 0 violations (Chromium + WebKit).
- Heading font fallback: Times scaled to Bodoni Moda's measured width (size-adjust 112.9%), so large headings don't re-wrap when the web font loads (About CLS went from 0.24 to 0.001).
- Stores page: removed entirely at the user's request (2026-12-03).

## SEO pass (2026-12-03)
- Structured data (JSON-LD): Organization + WebSite/SearchAction (home), Product with per-variant Offers, BlogPosting, BreadcrumbList, FAQPage (21 questions). All blocks parse as valid JSON on every page type.
- Unique meta descriptions on home, products, collections, pages and articles (preview reads SEO fields from fixtures; on Shopify they come from admin; see `docs/SEO_CONTENT.md`).
- Copy: grouped FAQ (21 Q, 6 topics), homepage SEO paragraph, About and Contact copy, PDP sales points and tabs, 28 product descriptions, 6 collection descriptions (shown below the grid, page 1 only), 3 journal guides, Delivery & returns and Press pages. Facts are assumptions in `docs/CONTENT_FACTS.md` (verify before launch).
- Lighthouse SEO 100 on home, FAQ, collection, PDP, article and About; performance 95–98 mobile / 100 desktop; a11y 0 violations on all changed pages. All functional suites pass; responsive 120/120 + 24/24; link crawl 0 broken.
- Articles now use a 720px reading column (deliberate departure from the reference's full-width body).
- Editorial redesign (2026-12-03, user request): FAQ, Contact, Journal and Article now share the About page's typography (content-blocks.css). Dead reference-era styles removed from page.css. Lighthouse 96–98 mobile / 100 desktop, best practices and SEO 100; a11y 0 violations (Chromium + WebKit); responsive 56/56 + 32/32 (WebKit).
- Brand name "Atelier" → "Cluttered" everywhere (D19). Form checks on all 10 forms (`tests/form-validation.mjs` 16/16 Chromium + WebKit). Home SEO copy moved into the editorial "Heading and text" section.
- Customer care hub `/pages/customer-care` (2026-12-03): six anchored help topics, SEO title/description, linked from both footers and "Track your order". Lighthouse 98/100, SEO 100, a11y 0 (Chromium + WebKit), responsive 8/8 both engines.
- Ring size guide `/pages/ring-size-guide` with three SVG drawings, mm chart and printable sizer (prints as one page, mm-unit SVG); "Size guide" link on ring PDPs; contact Press row removed; message cap 300 words. Lighthouse 97/100 (guide), 95/100 (ring PDP); a11y 0 both engines; form tests 16/16.
- Necklace and bracelet size guides (2026-12-03): reusable size-guide section with six new drawings; footer Customer care menu lists all three guides; PDP "Size guide" link by product type. Sold-out variant tiles now use the muted text colour (were 1.2:1 contrast, found on the tennis bracelet). Lighthouse 97/100, SEO 100; a11y 0 both engines; all suites pass.
- One footer on all pages (D20; reference-style non-home footer removed), social icons moved into it, 23/23 templates identical (`tests/footer-consistency.mjs`). Accounts: preview cookie sign-in, account flow 9/9 Chromium + WebKit, address form checks/caps, email shown on account page; fixed blur-validation swallowing the submit click. Phones: no text under 12px in footer/account pages; Lighthouse BP 100 on login/register/contact.
- Press page removed (footer "Cluttered" menu: Our story, Journal, Privacy). Privacy policy written (docs/policies/privacy-policy.html, ~870 words) for Settings → Policies; Shopify's .shopify-policy__* markup styled like the editorial pages; preview renders policies with that markup. Lighthouse 98/100, a11y 0.
- Homepage/editorial column widened (D21): up to 1320px content (60px margins at 1440, centred on wider screens; mobile unchanged), footer aligned to it. Responsive 88/88 + 16/16 WebKit; Lighthouse home 94/100, about 97/100.
- Footer full viewport width (D22): side padding clamp(24px, 4.5vw, 72px), 64–96px top padding, wider column gaps, slightly larger desktop type; mobile unchanged. Footer consistency 22/22, responsive 40/40 + 16/16 WebKit, a11y 0, Lighthouse BP/SEO 100.
