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

### `snippets/product-card.liquid` (C3, used by C2 and C4) — FINAL v1
```liquid
{%- render 'card-assets' -%}  {%- comment -%} once per section, at the top {%- endcomment -%}
<ul class="your-grid" role="list">
  {%- for product in collection.products limit: 8 -%}
    <li>{% render 'product-card', product: product, index: forloop.index, sizes: '(min-width: 750px) 25vw, 50vw' %}</li>
  {%- endfor -%}
</ul>
```
Params (all optional except `product`): `sizes` (default `(min-width: 750px) 25vw, 50vw`), `loading` (`lazy`/`eager`; blank → eager for `index` ≤ 4), `index`, `image_ratio` (`portrait` 2:3 default | `square` | `natural`), `show_secondary_image`, `show_quick_add`, `show_quick_view`, `show_swatches` (all default true; pass `false` to hide).
- Renders `div.product-card[data-product-card]` (`.product-card--sold-out`, `--on-sale`, `--has-secondary`) > `.card__media` (badge, slider, secondary hover image, quick add, quick view) > `.card__info` (`a.card__link.card__title` + `price`) > `ul.card__swatches`. No grid/wrapper: the caller owns the grid. The title link's `::after` makes the whole card clickable (`.product-card` is `position: relative`, so wrappers need nothing).
- `product` blank → placeholder card.
- Assets: `{% render 'card-assets' %}` emits `product-card.css` + `product-card.js` (a capture guard can't work across `render`, so each section includes it once; duplicates are harmless).
- Behaviour: desktop (≥750px + fine pointer) hover shows the 2nd image (0.2s fade) plus "QUICK ADD" and "Quick view" bars. Touch/mobile gets a scroll-snap image slider with dots and a round "+" quick add.
- Quick add, single variant: POST `/cart/add.js` with `sections: 'cart-drawer,header'`, then dispatches `cart:updated` ({cart, source:'product-card', sections}) and `cart:open`. Multi-variant: same as quick view.
- Quick view: dispatches a cancelable `quick-view:open` on document with `detail: { url, trigger }`. C3's quick-view.js claims it with `preventDefault()`. Unclaimed, it navigates to the PDP.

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
