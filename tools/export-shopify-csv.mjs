/**
 * Exports the placeholder jewellery catalogue (tools/preview/data/store.json, from make-catalogue.mjs)
 * as a Shopify product import CSV: tools/mock-data/products.csv.
 * SEO Title / SEO Description come from product.seo (first row of each product).
 * Images are not in the CSV (Shopify needs public URLs). Upload tools/preview/data/images/* to Files
 * and attach them per product, or re-run with IMAGE_BASE=https://cdn.example.com/path to fill "Image Src".
 *
 *   node tools/export-shopify-csv.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'preview', 'data', 'store.json'), 'utf8'));
const IMAGE_BASE = process.env.IMAGE_BASE ? process.env.IMAGE_BASE.replace(/\/$/, '') : '';

const COLS = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Option2 Name', 'Option2 Value',
  'Variant SKU', 'Variant Grams', 'Variant Inventory Tracker', 'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Fulfillment Service',
  'Variant Price', 'Variant Compare At Price', 'Variant Requires Shipping', 'Variant Taxable', 'Image Src', 'Image Position', 'Image Alt Text', 'SEO Title', 'SEO Description', 'Status'];
const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

const rows = [COLS.join(',')];
for (const p of data.products) {
  const opts = p.options.filter((o) => o.name !== 'Title');
  const images = p.images.nodes;
  const variants = p.variants.nodes;
  const lines = IMAGE_BASE ? Math.max(variants.length, images.length) : variants.length; // image-only rows are useless without public URLs
  for (let i = 0; i < lines; i++) {
    const v = variants[i];
    const img = images[i];
    const r = Object.fromEntries(COLS.map((c) => [c, '']));
    r.Handle = p.handle;
    if (i === 0) {
      Object.assign(r, { Title: p.title, 'Body (HTML)': p.descriptionHtml, Vendor: p.vendor, Type: p.productType, Tags: p.tags.join(', '), Published: 'TRUE', Status: 'active' });
      r['SEO Title'] = p.seo?.title || '';
      r['SEO Description'] = p.seo?.description || '';
      r['Option1 Name'] = opts[0]?.name || 'Title';
      if (opts[1]) r['Option2 Name'] = opts[1].name;
    }
    if (v) {
      const sel = Object.fromEntries(v.selectedOptions.map((s) => [s.name, s.value]));
      r['Option1 Value'] = opts[0] ? sel[opts[0].name] : 'Default Title';
      if (opts[1]) r['Option2 Value'] = sel[opts[1].name];
      Object.assign(r, {
        'Variant SKU': `${p.handle}-${i + 1}`.toUpperCase(), 'Variant Grams': 20, 'Variant Inventory Tracker': 'shopify',
        'Variant Inventory Qty': v.availableForSale ? 25 : 0, 'Variant Inventory Policy': 'deny', 'Variant Fulfillment Service': 'manual',
        'Variant Price': Number(v.price.amount).toFixed(2), 'Variant Compare At Price': v.compareAtPrice ? Number(v.compareAtPrice.amount).toFixed(2) : '',
        'Variant Requires Shipping': 'TRUE', 'Variant Taxable': 'TRUE',
      });
    }
    if (img && IMAGE_BASE) Object.assign(r, { 'Image Src': `${IMAGE_BASE}/${path.basename(img.url)}`, 'Image Position': i + 1, 'Image Alt Text': img.altText || `${p.title} ${p.productType}` });
    rows.push(COLS.map((c) => cell(r[c])).join(','));
  }
}
const out = path.join(ROOT, 'mock-data');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'products.csv'), rows.join('\n') + '\n');
const collections = data.collections.map((c) => ({
  handle: c.handle, title: c.title, descriptionHtml: c.descriptionHtml || '', seoTitle: c.seo?.title || '', seoDescription: c.seo?.description || '', products: c.productHandles,
}));
fs.writeFileSync(path.join(out, 'collections.json'), JSON.stringify(collections, null, 2));
console.log(`${data.products.length} products, ${rows.length - 1} CSV rows, ${collections.length} collections → ${out}`);
