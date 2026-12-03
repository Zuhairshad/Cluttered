# SEO setup and content map

What the theme does automatically, and what needs entering in Shopify admin. All copy follows `docs/CONTENT_FACTS.md`; check those facts first.

## Built into the theme
| Feature | Where |
|---|---|
| Title tag: page title, then tag filter / page number, then store name | `layout/theme.liquid` |
| Meta description, canonical URL, Open Graph and Twitter cards (incl. product price, article date) | `layout/theme.liquid`, `snippets/meta-tags.liquid` |
| Structured data (JSON-LD): Organization + WebSite with site search (home), Product with one Offer per variant (price, currency, stock), BlogPosting (articles), BreadcrumbList (product, collection, page, blog, article) | `snippets/structured-data.liquid` |
| FAQPage structured data from the FAQ blocks (toggle: "Add FAQ structured data") | `sections/faq.liquid` |
| One H1 per page; FAQ topics as H2 and questions as H3 | FAQ, About (Manifesto), collection, product |
| Collection description below the product grid, page 1 only (setting: "Collection description") | `sections/main-collection.liquid` |
| Homepage SEO paragraph with internal links (rich text, "Narrow text column") | `templates/index.json` → `seo-text` |
| Descriptive image alt text (product title on cards; alt text from Shopify media) | product card, galleries |
| Width-matched fallback font, so headings don't jump while loading (CLS) | `snippets/theme-styles.liquid` |

## Enter in Shopify admin
**Online Store → Preferences**
- Homepage title: `Everyday Gold-Plated Jewellery Online in Pakistan` (49 chars, store name is appended)
- Homepage meta description: `Shop everyday gold-plated jewellery online in Pakistan: earrings, necklaces, rings and bracelets. Nickel-free, with cash on delivery nationwide.` (144 chars)
- Social sharing image: a 1200×628 brand photo.

**Pages** (Online Store → Pages → page → "Search engine listing")
| Page (handle) | Template | SEO title | Meta description |
|---|---|---|---|
| About (`about`) | page.about | About Us – Everyday Jewellery Made in Small Batches | Nickel-free earrings, necklaces, rings and bracelets in 18k gold-plated and stainless steel. Small collections, everyday prices, delivered across Pakistan. |
| FAQ (`faqs`) | page.faq | FAQs – Delivery, Returns, Ring Sizes & Jewellery Care | Answers on delivery across Pakistan, cash on delivery, returns and exchanges, ring sizes, materials and caring for gold-plated jewellery. |
| Customer care (`customer-care`) | page.customer-care | Customer Care – Orders, Delivery, Returns & Help | Track your order, delivery across Pakistan, cash on delivery, 7-day returns and exchanges, warranty and jewellery care. We reply within one working day. |
| Ring size guide (`ring-size-guide`) | page.ring-size-guide | Ring Size Guide – Chart in mm & Printable Ring Sizer | Find your ring size at home: measure a ring or your finger, match it to our US 6, 7 and 8 chart in millimetres, or print our true-to-size ring sizer. |
| Necklace size guide (`necklace-size-guide`) | page.necklace-size-guide | Necklace Length Guide – Chart, Extenders & Layering | See where 36, 40, 45, 50 and 60 cm necklaces sit, measure a necklace you own and use the 5 cm extender to fine-tune your length. |
| Bracelet size guide (`bracelet-size-guide`) | page.bracelet-size-guide | Bracelet Size Guide – Measure Your Wrist | Measure your wrist at home, add room for a comfortable fit and match it to our bracelet chart. Chain bracelets adjust from 16.5 to 19.5 cm. |
| Contact (`contact`) | page.contact | Contact Us – Orders, Sizing and Gift Questions | Questions about an order, ring size or gift? Message us and we reply within one working day, Monday to Saturday. |
| Delivery & returns (`shipping`) | page | Delivery & Returns – Cash on Delivery Across Pakistan | Delivery in 2–4 working days to major cities, cash on delivery nationwide, free delivery on prepaid orders and 7-day exchanges. |

Page body copy for Delivery & returns is in `tools/preview/fixtures/pages-lead.json` (copy the HTML into the page's content).

**Privacy policy**: Shopify generates `/policies/privacy-policy` from **Settings → Policies → Privacy policy**. Paste `docs/policies/privacy-policy.html` there (switch the editor to HTML), after replacing the placeholder email and checking it with your own legal adviser. The theme styles Shopify's policy pages to match the editorial pages. The About, FAQ and Contact layouts come from their templates, so their page content can stay empty.

**Products**: import `tools/mock-data/products.csv` (includes Body HTML, SEO Title, SEO Description, image alt text). Replace with real copy when the real catalogue arrives.
**Collections**: create from `tools/mock-data/collections.json` (description HTML, SEO title and meta description per collection).
**Blog posts**: the three journal articles in `tools/preview/fixtures/pages-lead.json` (`blogs[0].articles`): paste content, use the excerpt as the meta description and excerpt.
**Navigation**: the footer's **Customer care** menu (handle `customer-care`) should be: Track your order → `/pages/customer-care#orders`, Delivery & returns → `/pages/shipping`, Ring size guide → `/pages/ring-size-guide`, Necklace size guide → `/pages/necklace-size-guide`, Bracelet size guide → `/pages/bracelet-size-guide`, FAQs → `/pages/faqs`, Contact → `/pages/contact`. Keep `/blogs/news` linked from the main menu.

## After launch
1. Remove the storefront password (search engines can't index a locked store).
2. Google Search Console: verify the domain, submit `/sitemap.xml` (Shopify generates it).
3. Test a product, the FAQ page and an article in Google's Rich Results Test.
4. Optional, once delivery and return terms are final: add `shippingDetails` and `hasMerchantReturnPolicy` to the Product structured data for merchant listings.
