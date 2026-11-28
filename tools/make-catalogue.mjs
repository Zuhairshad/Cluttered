/**
 * Generates the placeholder jewellery catalogue for the local preview:
 * tools/preview/data/store.json + tools/preview/data/images/*.webp.
 * Images are original abstract SVG renders (no reference-brand assets).
 *
 *   node tools/make-catalogue.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'preview', 'data');
const IMG = path.join(DIR, 'images');
fs.mkdirSync(IMG, { recursive: true });

const TONES = { gold: ['#e9dcc3', '#c9a45c'], silver: ['#e6e6e4', '#a7a9ad'], rose: ['#f0dcd4', '#c98f7d'], pearl: ['#efe9e1', '#d9cfc2'] };
const SHAPES = {
  earrings: (c) => `<circle cx="330" cy="560" r="120" fill="none" stroke="${c}" stroke-width="26"/><circle cx="670" cy="560" r="120" fill="none" stroke="${c}" stroke-width="26"/>`,
  necklaces: (c) => `<path d="M220 300 Q500 900 780 300" fill="none" stroke="${c}" stroke-width="14"/><circle cx="500" cy="690" r="48" fill="${c}"/>`,
  rings: (c) => `<circle cx="500" cy="620" r="170" fill="none" stroke="${c}" stroke-width="40"/><circle cx="500" cy="430" r="44" fill="#fff" stroke="${c}" stroke-width="8"/>`,
  bracelets: (c) => `<ellipse cx="500" cy="620" rx="250" ry="130" fill="none" stroke="${c}" stroke-width="30"/>`,
  sets: (c) => `<path d="M260 320 Q500 820 740 320" fill="none" stroke="${c}" stroke-width="12"/><circle cx="260" cy="900" r="60" fill="none" stroke="${c}" stroke-width="18"/><circle cx="740" cy="900" r="60" fill="none" stroke="${c}" stroke-width="18"/>`,
};
async function art(file, kind, tone, alt) {
  const [bg, fg] = TONES[tone];
  const shade = alt ? `<rect width="1000" height="1250" fill="${fg}" opacity=".18"/>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1250"><rect width="1000" height="1250" fill="${bg}"/>${shade}${SHAPES[kind](fg)}</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(path.join(IMG, file));
  return { url: `/images/${file}`, altText: '', width: 1000, height: 1250 };
}
async function banner(file, w, h, tone, label) {
  const [bg, fg] = TONES[tone];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${fg}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.7}" cy="${h * 0.5}" r="${h * 0.28}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${h * 0.02}"/><text x="${w * 0.06}" y="${h * 0.9}" font-family="Helvetica" font-size="${h * 0.035}" fill="#fff" fill-opacity=".7">${label}</text></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(path.join(IMG, file));
}

const CATS = {
  earrings: ['Halo Hoops', 'Lune Studs', 'Drop Pearl Earrings', 'Twist Huggies', 'Petal Studs', 'Orbit Drops', 'Mini Hoops', 'Starlit Ear Cuff'],
  necklaces: ['Solitaire Pendant', 'Herringbone Chain', 'Pearl Choker', 'Initial Necklace', 'Layered Chain', 'Coin Pendant'],
  rings: ['Stacking Band', 'Signet Ring', 'Halo Ring', 'Twisted Band', 'Open Pearl Ring', 'Dome Ring'],
  bracelets: ['Tennis Bracelet', 'Cuff Bangle', 'Paperclip Bracelet', 'Charm Bracelet', 'Bead Bracelet'],
  sets: ['Bridal Set', 'Everyday Set', 'Pearl Gift Set'],
};
const PRICE = { earrings: 2490, necklaces: 3990, rings: 2290, bracelets: 3290, sets: 6990 };
const TONE_ORDER = ['gold', 'silver', 'rose', 'pearl'];
const DESC = (t, kind) => `<p>${t} is a placeholder ${kind.replace(/s$/, '')} for the Stage 1 preview catalogue.</p><h3>Details</h3><ul><li>Placeholder material</li><li>Placeholder dimensions</li></ul>`;

let pid = 9000000000000, vid = 50000000000000, n = 0;
const products = [];
const collections = Object.keys(CATS).map((h) => ({ id: `gid://shopify/Collection/${600000 + products.length + h.length}`, handle: h, title: h[0].toUpperCase() + h.slice(1), description: '', descriptionHtml: '', seo: { title: null, description: null }, image: null, productHandles: [] }));

for (const [kind, titles] of Object.entries(CATS)) {
  for (const [i, title] of titles.entries()) {
    n++;
    const handle = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const tones = kind === 'sets' ? ['gold'] : i % 3 === 0 ? ['gold', 'silver'] : [TONE_ORDER[n % 4]];
    const images = [];
    for (const tone of tones) {
      images.push({ ...(await art(`${handle}-${tone}-1.webp`, kind, tone, false)), altText: `${title} in ${tone}` });
      images.push({ ...(await art(`${handle}-${tone}-2.webp`, kind, tone, true)), altText: `${title} in ${tone}, detail` });
    }
    const soldOut = n % 7 === 0;
    const onSale = n % 4 === 0;
    const price = PRICE[kind] + (i % 3) * 500;
    const sizes = kind === 'rings' ? ['6', '7', '8'] : null;
    const options = [];
    if (tones.length > 1) options.push({ name: 'Color', optionValues: tones.map((t) => ({ name: t[0].toUpperCase() + t.slice(1), swatch: null })) });
    if (sizes) options.push({ name: 'Size', optionValues: sizes.map((s) => ({ name: s, swatch: null })) });
    const combos = options.length ? options.reduce((acc, o) => acc.flatMap((a) => o.optionValues.map((v) => [...a, { name: o.name, value: v.name }])), [[]]) : [[{ name: 'Title', value: 'Default Title' }]];
    const variants = combos.map((sel, j) => {
      const tone = (sel.find((s) => s.name === 'Color')?.value || tones[0]).toLowerCase();
      return {
        id: `gid://shopify/ProductVariant/${vid++}`, title: sel.map((s) => s.value).join(' / '),
        availableForSale: !soldOut && !(sizes && j === combos.length - 1),
        price: { amount: String(price) }, compareAtPrice: onSale ? { amount: String(Math.round(price * 1.4 / 10) * 10) } : null,
        selectedOptions: sel, image: images[tones.indexOf(tone) * 2],
      };
    });
    if (!options.length) options.push({ name: 'Title', optionValues: [{ name: 'Default Title', swatch: null }] });
    products.push({
      id: `gid://shopify/Product/${pid++}`, handle, title, vendor: 'Atelier', productType: kind.replace(/s$/, ''), tags: [kind, n <= 10 ? 'new' : 'core'],
      description: DESC(title, kind).replace(/<[^>]+>/g, ' '), descriptionHtml: DESC(title, kind),
      createdAt: new Date(Date.UTC(2026, 10, 30 - n)).toISOString(), availableForSale: variants.some((v) => v.availableForSale),
      seo: { title: null, description: null }, options, featuredImage: images[0], images: { nodes: images }, variants: { nodes: variants },
      collections: { nodes: [{ handle: kind, title: kind }] },
    });
    collections.find((c) => c.handle === kind).productHandles.push(handle);
  }
}
const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12).map((p) => p.handle);
collections.push({ id: 'gid://shopify/Collection/600900', handle: 'new-arrivals', title: 'New Arrivals', description: '', descriptionHtml: '', seo: { title: null, description: null }, image: null, productHandles: newest });

for (const [f, w, h, tone, label] of [
  ['hero-1.webp', 2400, 1200, 'gold', 'placeholder hero'], ['hero-mobile-1.webp', 1000, 1400, 'gold', 'placeholder hero'],
  ['editorial-1.webp', 2400, 1000, 'rose', 'placeholder editorial'], ['story-1.webp', 1400, 1600, 'pearl', 'placeholder story'],
  ...Object.keys(CATS).map((k, i) => [`category-${k}.webp`, 1000, 1250, TONE_ORDER[i % 4], k]),
]) await banner(f, w, h, tone, label);

fs.writeFileSync(path.join(DIR, 'store.json'), JSON.stringify({ snapshotOf: 'placeholder', takenAt: new Date().toISOString(), products, collections, pages: [
  { id: 'gid://shopify/Page/1', handle: 'about', title: 'About', body: '<p>Placeholder about page.</p>', bodySummary: '', seo: { title: null, description: null } },
  { id: 'gid://shopify/Page/2', handle: 'contact', title: 'Contact', body: '', bodySummary: '', seo: { title: null, description: null } },
], blogs: [{ handle: 'news', title: 'News', articles: [] }] }, null, 1));
console.log(`${products.length} products, ${collections.length} collections → ${DIR}`);
