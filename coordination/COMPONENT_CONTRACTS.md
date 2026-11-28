# Component contracts and file ownership

Only the owner edits a file. To change someone else's file, message its owner (or the lead) with the exact change.
Paths are relative to `theme/`.

## Ownership

| Owner | Files |
|---|---|
| **C1 lead** (shad-f5) | `layout/*`, `config/*`, `assets/base.css`, `assets/theme.js`, `snippets/{meta-tags,theme-styles,icons,responsive-image}.liquid`, `sections/{main-page,main-404}.liquid`, `sections/*-group.json` **structure** (each owner adds its own section entry), `templates/{page,404,password}.json`, `locales/*` top level, everything outside `theme/` except each agent's own test files |
| **C2 homepage** (shad-9f) | `sections/{announcement-bar,header,footer,hero-banner,category-grid,featured-collection,editorial-banner,info-strip,brand-story,newsletter,…other homepage sections}.liquid`, `snippets/{header-*,menu-drawer*,footer-*}.liquid`, `assets/{header,footer,home}.css`, `assets/{header,home}.js`, `templates/index.json`, header-group + footer-group entries |
| **C3 discovery** (shad-3f) | `snippets/{product-card,card-*,price,facets*,pagination}.liquid`, `sections/{main-collection,main-list-collections,main-search,predictive-search,quick-view}.liquid`, `assets/{product-card,collection,search}.css`, `assets/{facets,search,quick-view}.js`, `templates/{collection,list-collections,search}.json` |
| **C4 commerce** (shad-58) | `sections/{main-product,product-recommendations,cart-drawer,main-cart}.liquid`, `snippets/{product-form,product-gallery,variant-picker,quantity-input,cart-line-item}.liquid`, `assets/{product,cart}.css`, `assets/{product,cart}.js`, `templates/{product,cart}.json`, overlay-group entry for cart-drawer |

Locales: add strings only under your namespace in `locales/en.default.json` (`homepage.*`/`sections.<yours>` for C2, `discovery.*` for C3, `products.*`/`cart.*` for C4). The same goes for `en.default.schema.json` → `sections.<section_name>`. If the JSON conflicts on merge, the lead resolves it.

Tests: `tests/<area>-*.mjs` belong to their area owner. `tests/lib/*` and the shared capture/compare scripts belong to the lead.

## Shared interfaces

### `snippets/product-card.liquid` (C3, used by C2 and C4)
```liquid
{% render 'product-card', product: product, sizes: '(min-width: 990px) 25vw, 50vw', loading: 'lazy', show_quick_view: true %}
```
- Renders one `<div class="product-card">` (C3 picks the markup and documents it here). No section wrapper or grid. The caller owns the grid.
- With `product` blank it renders a placeholder card (onboarding state in the Theme Editor).
- Styles: `product-card.css`, which the card loads itself (`{{ 'product-card.css' | asset_url | stylesheet_tag }}` once per page via a `capture` guard).

### `snippets/price.liquid` (C3, used by the card, PDP and cart)
```liquid
{% render 'price', product: product, variant: variant, show_compare: true, class: '' %}
```
Outputs `.price` with `.price__regular`, `.price__sale`, `.price__compare` (s-tag) and a sold-out state via `.price--sold-out`.

### `snippets/product-form.liquid` (C4, used by the PDP and C3's quick view)
`{% render 'product-form', product: product, section_id: section.id, context: 'pdp' | 'quick-view' %}`. Native `{% form 'product' %}`, enhanced by `product.js`.

### Cart events (C4 owns them, everyone may listen or dispatch)
- After any successful cart mutation, dispatch `document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart, source } }))`.
- To open the drawer: `document.dispatchEvent(new CustomEvent('cart:open'))`. The header cart link carries `data-cart-toggle` and falls back to `/cart` without JS.
- The header cart count element: `<span data-cart-count>`. C2 renders it, and C4's `cart.js` updates it on `cart:updated`.
- Add-to-cart uses `/cart/add.js` with `sections: 'cart-drawer,header'` (Section Rendering API) so the drawer HTML comes from the server.

### Overlays (drawers, modals, search)
- Use `Theme.trapFocus(el)` / `Theme.releaseFocus(trigger)`, `Theme.lockScroll()` / `Theme.unlockScroll()` from `theme.js`.
- Close on `theme:escape` (dispatched on document for Escape) and on overlay click. Respect `prefers-reduced-motion` (handled globally in base.css).
- Only one overlay is open at a time: dispatch `overlay:open` with `detail.id` before opening, and close yourself when another id opens.

### CSS
- Use tokens from `coordination/DESIGN_SYSTEM.md` (`var(--…)`). Do not hard-code brand colours or fonts in component CSS.
- Section wrapper: `.page-width` for contained content. Full-bleed sections omit it.
- BEM-ish class names prefixed by the component (`.header__…`, `.card__…`, `.pdp__…`).
- Breakpoints (provisional until Phase 0 is done): 750px (tablet) and 990px (desktop). Use min-width media queries.

### Section schema
- Every merchant-visible string, image, link, collection and colour choice is a setting. Use `t:` keys under your namespace.
- Every homepage section has a `presets` entry so it can be added in the editor. `main-*` sections have no presets.
