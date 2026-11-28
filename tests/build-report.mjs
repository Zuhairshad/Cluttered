#!/usr/bin/env node
/**
 * Visual comparison report: reference vs local for every template at 1440 and 390.
 *   node tests/build-report.mjs [--base http://localhost:9400]
 * Captures local pages (capture-local), runs compare-screenshots (media masked) per pair, and writes
 * qa/report/index.html with side-by-side images and the measured numbers. Reference images stay local (never published).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { QA_DIR, REF_DIR, parseArgs, ensureDir, readJson } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const base = String(args.base || 'http://localhost:9400').replace(/\/$/, '');
const node = process.execPath;
const here = path.dirname(new URL(import.meta.url).pathname);

// [key, label, local path, reference file stem for 1440 (desktop) and 390 (mobile)]
const PAGES = [
  ['home', 'Homepage', '/', 'homepage-1440x900-full', 'homepage-390x844-full'],
  ['collection', 'Collection (all)', '/collections/all', 'collection-all-1440x900-full', 'collection-all-390x844-full'],
  ['collection-rings', 'Collection (rings)', '/collections/rings', 'collection-rings-1440x900-full', 'collection-rings-390x844-full'],
  ['product-variants', 'Product with variants', '/products/stacking-band', 'product-arab-letter-racket-bracelet-dark-green-1440x900-full', 'product-arab-letter-racket-bracelet-dark-green-390x844-full'],
  ['product-ring', 'Product (ring)', '/products/halo-ring', 'product-harper-ring-1440x900-full', 'product-harper-ring-390x844-full'],
  ['cart-empty', 'Cart (empty)', '/cart', 'cart-page-empty-1440x900-full', 'cart-page-empty-390x844-full'],
  ['search', 'Search results', '/search?q=ring', 'search-results-ring-1440x900-full', 'search-results-ring-390x844-full'],
  ['about', 'About', '/pages/about', 'page-about-1440', 'page-about-390'],
  ['faq', 'FAQ', '/pages/faqs', 'page-faq-1440', 'page-faq-390'],
  ['contact', 'Contact', '/pages/contact', 'page-contact-1440', 'page-contact-390'],
  ['stores', 'Our stores', '/pages/our-stores', 'page-stores-1440', 'page-stores-390'],
  ['blog', 'Blog', '/blogs/news', 'blog-1440', 'blog-390'],
  ['404', '404', '/this-page-does-not-exist', '404-1440', '404-390'],
];
const VPS = [['1440', 'desktop', 3], ['390', 'mobile', 4]];
const OUT = ensureDir(path.join(QA_DIR, 'report'));
const rows = [];

for (const [key, label, url, ref1440, ref390] of PAGES) {
  const name = `report-${key}`;
  for (const [vp, cls, refIdx] of VPS) {
    const refStem = [null, null, null, ref1440, ref390][refIdx];
    const refSrc = path.join(REF_DIR, 'screenshots', cls, `${refStem}.png`);
    if (!fs.existsSync(refSrc)) { console.warn(`missing reference ${refSrc}`); continue; }
    // compare-screenshots expects <name>-<vp>.png; link the reference capture (and its geometry, when one exists) under the report name.
    // Some Phase 0 captures were taken at 2× DPR (e.g. 780px wide for 390). Normalise to the CSS viewport width so pixels compare 1:1.
    const refLink = path.join(REF_DIR, 'screenshots', cls, `${name}-${vp}.png`);
    fs.rmSync(refLink, { force: true });
    const refMeta = await sharp(refSrc).metadata();
    if (refMeta.width !== Number(vp)) await sharp(refSrc).resize({ width: Number(vp) }).png().toFile(refLink);
    else fs.symlinkSync(refSrc, refLink);
    const refScale = refMeta.width / Number(vp);
    const geoSrc = path.join(REF_DIR, 'geometry', `${refStem}.json`);
    const geoLink = path.join(REF_DIR, 'geometry', `${name}-${vp}.json`);
    fs.rmSync(geoLink, { force: true }); if (fs.existsSync(geoSrc)) fs.symlinkSync(geoSrc, geoLink);
    execFileSync(node, [path.join(here, 'capture-local.mjs'), '--base', base, '--path', url, '--name', name, '--viewports', vp], { stdio: 'inherit' });
    execFileSync(node, [path.join(here, 'compare-screenshots.mjs'), '--name', name, '--viewports', vp, '--mask-media'], { stdio: 'ignore' });
    const report = readJson(path.join(QA_DIR, 'diff', name, `${vp}-report.json`));
    // Web-sized side-by-side (reference left, ours right), capped in height to keep the page light.
    const local = path.join(QA_DIR, 'local', cls, `${name}-${vp}.png`);
    const W = vp === '1440' ? 560 : 260;
    const CAP = 2600;
    const [a, b] = await Promise.all([refLink, local].map(async (f) => {
      const r = await sharp(f).resize({ width: W }).toBuffer({ resolveWithObject: true });
      return r.info.height <= CAP ? r : sharp(r.data).extract({ left: 0, top: 0, width: r.info.width, height: CAP }).toBuffer({ resolveWithObject: true });
    }));
    const H = Math.max(a.info.height, b.info.height);
    const img = `${key}-${vp}.jpg`;
    await sharp({ create: { width: W * 2 + 12, height: H, channels: 3, background: '#d9d6d2' } })
      .composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: W + 12, top: 0 }])
      .jpeg({ quality: 72 }).toFile(path.join(OUT, img));
    fs.copyFileSync(path.join(QA_DIR, 'diff', name, `${vp}-diff.png`), path.join(OUT, `${key}-${vp}-diff.png`));
    rows.push({ key, label, url, vp, img, diff: `${key}-${vp}-diff.png`, sim: report.similarityPct, ink: report.inkSimilarityPct, masked: report.maskedPct,
      refH: report.size.reference[1], locH: report.size.local[1], refStem, refScale });
  }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stage 1 comparison report</title>
<style>
:root{--bg:#faf9f7;--fg:#241b1d;--muted:#655c60;--line:#e8e8e1;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#161314;--fg:#eee9e6;--muted:#a69ca0;--line:#332d2f;--card:#1f1b1c}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,-apple-system,sans-serif}
main{max-width:1240px;margin:0 auto;padding:32px 16px 80px}h1{font-size:24px;margin:0 0 4px}p.lead{color:var(--muted);margin:0 0 24px}
table{width:100%;border-collapse:collapse;margin:0 0 40px;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}th{font-weight:600}
td.num{text-align:right}section{margin:0 0 48px}h2{font-size:18px;margin:0 0 4px}.meta{color:var(--muted);margin:0 0 12px}
.pair{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}.pair figure{margin:0;background:var(--card);border:1px solid var(--line);padding:8px;max-width:100%}
.pair img{display:block;max-width:100%;height:auto}figcaption{color:var(--muted);font-size:12px;margin-top:6px}a{color:inherit}
.legend{display:flex;gap:24px;color:var(--muted);font-size:12px;margin:0 0 8px}
</style></head><body><main>
<h1>Stage 1 comparison report</h1>
<p class="lead">Reference (left) vs our theme on the local preview (right). Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC by tests/build-report.mjs.
Reference captures taken at 2× pixel density are scaled to CSS pixels first. Similarity = 100 − pixel mismatch % with image areas masked (our placeholder art differs by design). Ink similarity counts only non-background pixels, so it is much stricter.
Content (product names, copy, photography) differs by design. Layout, type and spacing are what is being recreated.</p>
<table><thead><tr><th>Page</th><th>Viewport</th><th class="num">Similarity</th><th class="num">Ink similarity</th><th class="num">Masked</th><th class="num">Page height, CSS px (ref / ours)</th></tr></thead><tbody>
${rows.map((r) => `<tr><td><a href="#${r.key}">${esc(r.label)}</a></td><td>${r.vp}</td><td class="num">${r.sim}%</td><td class="num">${r.ink}%</td><td class="num">${r.masked}%</td><td class="num">${r.refH} / ${r.locH}</td></tr>`).join('\n')}
</tbody></table>
${PAGES.map(([key, label, url]) => { const rs = rows.filter((r) => r.key === key); if (!rs.length) return ''; return `<section id="${key}"><h2>${esc(label)}</h2><p class="meta">Ours: ${esc(url)}</p>
<div class="legend"><span>Left: reference</span><span>Right: ours</span></div><div class="pair">${rs.map((r) => `<figure><img src="${r.img}" alt="${esc(label)} at ${r.vp}px, reference left, ours right" loading="lazy"><figcaption>${r.vp}px · similarity ${r.sim}% · ink ${r.ink}% · <a href="${r.diff}">diff overlay</a></figcaption></figure>`).join('')}</div></section>`; }).join('\n')}
</main></body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 2));
console.log(`report: ${path.join(OUT, 'index.html')} (${rows.length} comparisons)`);
