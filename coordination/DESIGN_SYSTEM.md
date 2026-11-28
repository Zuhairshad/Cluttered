# Design system

Status: MEASURED (global tokens), REVISED after Phase 0 (D8–D14) on 2026-11-28 from reference.example computed styles at 1920/1440/768/390. Source data: `reference/design-tokens.json` (clean) and `reference/design-tokens.raw.json` (raw dump, `tests/extract-tokens.mjs`).
Component-level values (spacing, motion) live in each area's `reference/notes/*.md`.

**The reference runs Shopify's Impulse 8.0.0 theme with heavy custom CSS. Impulse is a licensed theme: never copy its Liquid/CSS/JS. Observe its behaviour and write our own code.**

## Colours → settings → CSS vars
| Role | Value | Setting | CSS var |
|---|---|---|---|
| Page background | #FFFFFF | color_background | --color-bg |
| Soft background (tiles, strips) | #F1EFEF | color_background_soft | --color-bg-soft |
| Body text | #1D1D1D | color_text | --color-text |
| Headings | #241B1D | color_heading | --color-heading |
| Muted text | #655C60 | color_text_muted | --color-text-muted |
| Nav + footer text | #321004 | color_nav_text | --color-nav-text |
| Border | #E8E8E1 | color_border | --color-border |
| Soft border | #DED9D9 | color_border_soft | --color-border-soft |
| Accent (announcement bar, CTA) | #420303 | color_accent | --color-accent |
| Text on accent | #FFFFFF | color_accent_text | --color-accent-text |
| Button | #420303 / #FFFFFF | color_button(_text) | --color-button-bg / --color-button-text |
| Sale price | #1D1D1D | color_sale | --color-sale |
| Highlight (rose) | #B77E70 | color_highlight | --color-highlight |

## Type (base.css)
| Class / var | Desktop | ≤768 | Font |
|---|---|---|---|
| `.h-display` | 57.6px / 1.12 / -0.025em | (measure in hero) | heading |
| `.h2` --fs-h2 | 34px / 1.18 / -0.015em | 29px | heading |
| `.h3` --fs-h3 | 26px / 1.1 / -0.01em | 21px | heading |
| `.h4` --fs-h4 | 17px / 1.25 | 15px | body |
| body --fs-body | 13px / 1.5, weights 400/500 | 12px | body |
| `.text-small` | 12px | 11px | body |
| `.text-nav` | 12px, 300, 0.1em, uppercase | | body |

Fonts: heading = Bodoni Moda 400 (`bodoni_moda_n4`), standing in for the reference's self-hosted Bodoni. Body = Roboto Flex from Google Fonts (setting `type_body_roboto_flex`, default on), with fallback `roboto_n4`.

## Layout
- `.page-width`: fluid, 30px side padding at ALL widths (the reference uses no max width up to 1920). Settings: `page_width` (max, default 2400), `page_gutter_desktop` 30, `page_gutter_mobile` 30.
- Grid gutter: 17px. Drawer padding: 20px.
- **Breakpoints: mobile ≤768px, desktop ≥769px** (primary). Others seen: 959/960, 1024, 1050, 1140. Write media queries as `(max-width: 768px)` / `(min-width: 769px)`.

## Motion
- Default easing token `--ease-standard: cubic-bezier(0.165, 0.84, 0.44, 1)` and durations `--duration-fast/base/slow` = .2/.3/.45s are PROVISIONAL. Use the values you measured per component and record them in your notes.
- Reduced motion is handled globally in base.css.

## Shared primitives (base.css)
`.page-width`, `.button` (44px tall, 0 18px padding, square, 12px), `.button--secondary`, `.rte`, `.visually-hidden`, `.placeholder-svg`, `.text-muted`, `.text-nav`.

## Phase 0 rulings (2026-11-28)
**Rule: the live reference wins.** Global tokens are defaults; when a component's measured value differs, use the measured value in that component's CSS and cite it in your notes. Don't change shared tokens locally: ask the lead.

| # | Ruling | Token / primitive |
|---|---|---|
| D8 | The homepage body sits in a 1160px column with 24px padding (16px ≤767), giving 1112px of content. The header and announcement keep the fluid 30px gutter. | `.page-width--narrow`, `--page-width-narrow` |
| D9 | Breakpoints: the 768/769 global split stays the default. Use the reference's per-component breakpoints where measured (e.g. homepage 767 and 1000). | — |
| D10 | Body ink is #241B1D (`--color-text`). #1D1D1D is the shell text (mega menu, drawers, PDP meta), exposed as `--color-text-shell`. | `color_text`, `color_text_shell` |
| D11 | Slate #3E4857 secondary button: quick view bar, Buy it now, cart-page checkout, pagination arrows, active filter tags. | `.button--alt`, `--color-button-alt-bg/-text` |
| D12 | Caps titles (collection H1, PDP/drawer/cart titles) use Roboto Flex 300, uppercase, 0.1em, 22px desktop / 18.7px mobile. They are not Bodoni. | `.title-caps`, `--fs-caps-title` |
| D13 | Buttons: 44px default (newsletter), 50px on the PDP (`.button--lg`), 42px for drawer checkout (in cart CSS). Disabled = #F6F6F6/#B6B6B6. Hovers are instant (no transition). | `.button--lg`, `.button--full`, `--color-disabled-*` |
| D14 | New colours: footer bg #F6F3F2, input border #B9B0B2, image bg #EEEEEE, faint border #F0EDED, panel #F6F6F6. | `--color-footer-bg`, `--color-input-border`, `--color-bg-image`, `--color-border-faint`, `--color-bg-panel` |
| D15 | Collection grid gutters follow the measured values in collection.css (desktop 18/30 edges and 16px between columns; mobile ~12px edges and 2px gap), not `--grid-gutter`. | — |
| D16 | The header is not sticky (measured). There is no brand-story section: the newsletter lives in the footer brand column. We build only what exists. | — |

Motion tokens: `--ease-drawer` cubic-bezier(.165,.84,.44,1) (drawer .45s, cart drawer .25s), `--ease-menu` cubic-bezier(.2,.06,.05,.95) (mega menu .3s), overlay rgba(230,230,230,.6) in .35s / out .25s ease.
