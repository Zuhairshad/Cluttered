# Theme Editor guide

How a merchant changes the storefront without touching code. Everything below is in **Online Store → Themes → Customize**.

## Theme settings (gear icon)
| Group | What it controls |
|---|---|
| Colors | Page/soft/panel/footer backgrounds, body text (`#241B1D`), menu and drawer text, headings, muted text, borders, accent (announcement bar, primary buttons), secondary "slate" button (quick view, Buy it now, cart checkout), disabled button, sale price, highlight. |
| Typography | Heading font (default Bodoni Moda), body font (default Roboto), and "Use Roboto Flex for body text" (bundled, on by default). |
| Layout | Maximum page width and side padding for desktop and mobile. |
| Brand | Favicon. |
| Cart | Drawer or page. |

## Header group (every page)
- **Announcement bar**: add one block per message. They rotate on an interval (seconds). Each has optional uppercase text and a link.
- **Header**: logo image and width (desktop and mobile), menu (choose a navigation menu; split around the logo when "Split menu" is on), social links for the mobile drawer. The mega menu comes from second-level and third-level links in the chosen menu.

## Footer group
- **Footer (editorial)**: shown on the homepage by default ("Show on" setting). Blocks: brand (logo, tagline, link, newsletter), menu columns.
- **Footer (standard)**: shown on every other page by default. Blocks: newsletter + social, customer-care menu, menu columns (one column per top-level link of the chosen menu, children listed below).
- In the editor, a footer hidden on the current template still renders faded so it stays selectable.

## Homepage (templates/index.json)
Sections can be added, removed and reordered:
- **Category bar**: a menu of category links under the header.
- **Hero banner**: desktop and mobile images, focal point, overlay opacity, heading, button label and link.
- **Category grid / Category row**: blocks per category (collection, image, title, link label, style).
- **Featured collection**: heading, link label, collection, product count.
- **Collection showcase**: paired editorial image + product rows ("chapters"). Blocks set the collection, image, heading and link label.
- **Info strip**: delivery/payment lines with optional links.
- **Rich text**, **Image with rich text**, **Product grid** and **FAQ** can also be added on any page template.

## Collections, search and product
- **Collection page**: products per page, sort visibility, optional filtering (Shopify Search & Discovery filters, sidebar or drawer; off by default, as on the reference), and collection description.
- **Search page**: filters (sidebar on desktop, drawer on mobile) come from Search & Discovery.
- **Product page (main-product)**: block order (title, price, variant picker, buy buttons, sales points, description, accordions such as delivery/care, share). Gallery image ratio is portrait 2:3 (default) or natural. Accordion content can use dynamic sources (product metafields such as `custom.care`).
- **Product recommendations**: Shopify's related products plus "Recently viewed".
- **Quick view** uses the `product.quick-view` template, so edit its blocks there.

## Content pages
Create a page in **Online Store → Pages**, then choose its template:
- `page` (default): breadcrumb, caps title, page content.
- `page.about`: our own layout: "Manifesto" (H1 sentence; type [1] [2] [3] to set small images inside the text), "Index list" (numbered words; on desktop, hovering a row floats its image beside the cursor), "Process strip" (swipeable steps) and "Statement". All four can be added to any page.
- `page.faq`: FAQ accordion (one block per question) plus rich text.
- `page.contact`: centred rich text plus the contact form (submissions go to the store email).

## 404 and cart
- **404**: message, then a Product grid ("Popular picks", choose a collection).
- **Cart**: cart drawer settings (discount field) in the overlay group, the cart page, and recently viewed / popular picks below it.

## Menus to create in Navigation
`main-menu` (with nested mega-menu columns), `footer-shop` (footer link columns), `customer-care`, and the category bar menu. All menus are jewellery-only by default.

## SEO-related settings
- **FAQ section**: "Topic heading" blocks group questions (H2); "Add FAQ structured data" outputs FAQPage markup (keep it on one FAQ page only).
- **Collection page → Collection description**: Hidden / Under the title / Below the products (default; page 1 only).
- **Rich text → Narrow text column**: readable column for SEO copy (used above the home footer).
- **Product page tabs**: a product's own metafield (e.g. `custom.care`) replaces the shared tab text for that product.
- Page titles and meta descriptions are entered in Shopify admin; see `docs/SEO_CONTENT.md`.

## Editorial pages (same typography as About)
- **FAQ**: eyebrow + large heading + intro; topic headings become a numbered, sticky topic list on desktop; questions open with a plus/minus.
- **Contact form**: eyebrow, large heading, text and numbered "Contact detail" blocks (label + text) beside the form. "Note under the button" is optional.
- **Blog posts (Journal)**: eyebrow, heading (empty = blog title) and intro; the newest article is featured, the rest are numbered rows (hover image on desktop).
- **Article**: link back to the journal, large title, reading time, wide image ("Show featured image"), "Show more articles" at the end.
- **Heading and text**: eyebrow + serif heading beside rich text and a link (used for the home page's SEO copy).

## Form checks
Every form (contact, newsletter sign-ups, comments, login, register, password reset) is checked in the browser before it's sent (`assets/form-validate.js`): required fields, valid email, names (letters in any script, spaces, hyphens, apostrophes), Pakistani/international phone numbers (10–13 digits), minimum lengths and matching password confirmation. Character caps: name 80, email 254, phone 20, message and comment 2,000 (with a live counter), passwords 5–40. Error text lives in `locales/en.default.json` → `forms.validation`. Shopify still validates on the server.
- `page.customer-care`: Manifesto (H1) → Index list of help topics (each row links to `/pages/customer-care#<anchor>`) → six "Heading and text" sections with anchors `orders`, `delivery`, `payment`, `returns`, `warranty`, `care` → Statement. Footer menu headings can link to a page ("Title link" / "Heading link"); both footers link "Customer care" here.
- `page.ring-size-guide`: "Ring size guide" section (three illustrated steps, chart from "Size" blocks, printable true-to-scale sizer; "Print the sizer" prints only the sizer) → tips → statement. Product page → Variant picker → "Size guide link" shows a link beside the option named in "Show the link beside this option" (default Size).
- Contact form message and article comments are capped at 300 words (live word counter).
- `page.necklace-size-guide` / `page.bracelet-size-guide`: "Size guide" section (chart rows with up to four columns, optional drawing beside the chart, illustrated steps) → tips → statement. Product page → "Size guide link" block picks the guide from the product type (necklace/set → necklace guide, bracelet → bracelet guide).

## Customer accounts
- The theme's account pages (sign in, create account, forgot password, account, order, addresses, activate, reset) post to Shopify's standard customer forms. They're used when **Settings → Customer accounts** is set to **classic / legacy accounts**.
- With Shopify's **new customer accounts** (the default on new stores), customers sign in on Shopify's hosted page with a one-time email code, and these theme pages aren't shown; the header's account icon still links there correctly.
- Every account form has browser checks and caps (names 50, email 254, passwords 5–40, address lines 100, city 50, postcode 10, phone 20), and the address form requires last name, address and city.
- The local preview simulates sign-in with a cookie so the pages can be clicked through (`tests/account-flow.mjs`); real sign-in needs the store.

## Footer
One footer on every page (D20): brand + tagline + newsletter + social icons, then Explore, Customer care and Cluttered menus. Edit it once in the footer group; `tests/footer-consistency.mjs` checks that every template renders the same footer.
