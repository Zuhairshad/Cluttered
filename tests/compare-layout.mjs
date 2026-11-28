#!/usr/bin/env node
/**
 * Live component comparison: for each selector pair, measure the bounding box and computed styles on the reference and on our theme.
 *   node tests/compare-layout.mjs --spec tests/layout-specs/header.json [--base http://localhost:9400] [--viewports 1440,390]
 * Spec: { "name": "header", "refUrl": "https://reference.example/", "localPath": "/",
 *         "pairs": [ { "label": "logo", "ref": "header .logo img", "local": ".header__logo img", "props": ["fontSize"], "tolerance": 2 } ] }
 * Default props: width, height, x, y (page), fontSize, lineHeight, fontWeight, letterSpacing, color, backgroundColor, padding*, gap.
 * Optional "yAnchor": { "ref": "<selector>", "local": "<selector>" } — y values are measured relative to that element's top
 * on each side (e.g. the first element under the header), so a missing/different header doesn't mask real vertical differences.
 * Writes qa/layout/<name>/<vp>.json and summary.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { QA_DIR, pickViewports, launch, newPage, gotoPolite, dismissOverlays, primeLazyContent, stabilise, sleep, MIN_DELAY_MS, parseArgs, readJson, writeJson, ensureDir } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.spec) { console.error('Missing --spec'); process.exit(1); }
const spec = readJson(path.resolve(args.spec));
const base = String(args.base || process.env.THEME_URL || 'http://localhost:9400').replace(/\/$/, '');
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : null);
const outDir = ensureDir(path.join(QA_DIR, 'layout', spec.name));
const DEFAULT_PROPS = ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'fontFamily', 'color', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'columnGap', 'rowGap', 'borderBottomWidth', 'textTransform'];

async function measure(page, pairs, side) {
  return page.evaluate(({ pairs, side, DEFAULT_PROPS }) => pairs.map((p) => {
    const el = Array.from(document.querySelectorAll(p[side])).find((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    if (!el) return null;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const out = { x: Math.round(r.x), y: Math.round(r.y + scrollY), width: Math.round(r.width), height: Math.round(r.height) };
    for (const k of p.props || DEFAULT_PROPS) out[k] = cs[k];
    return out;
  }), { pairs, side, DEFAULT_PROPS });
}
const num = (v) => (typeof v === 'number' ? v : /^-?[\d.]+px$/.test(v) ? parseFloat(v) : null);

const browser = await launch();
const summary = [`# Layout compare: ${spec.name}`, ''];
for (const [i, vp] of viewports.entries()) {
  if (i) await sleep(MIN_DELAY_MS);
  const ref = await newPage(browser, vp), loc = await newPage(browser, vp);
  try {
    await gotoPolite(ref.page, spec.refUrl); await dismissOverlays(ref.page); await primeLazyContent(ref.page); await stabilise(ref.page);
    await gotoPolite(loc.page, base + (spec.localPath || '/'), { settle: 400 }); await primeLazyContent(loc.page); await stabilise(loc.page);
    const R = await measure(ref.page, spec.pairs, 'ref'), L = await measure(loc.page, spec.pairs, 'local');
    if (spec.yAnchor) {
      const [ra] = await measure(ref.page, [spec.yAnchor], 'ref'), [la] = await measure(loc.page, [spec.yAnchor], 'local');
      if (!ra || !la) throw new Error(`yAnchor not found on ${!ra ? 'reference' : 'local'}`);
      R.forEach((m) => { if (m) m.y -= ra.y; }); L.forEach((m) => { if (m) m.y -= la.y; });
      summary.push(`(y relative to yAnchor: reference ${ra.y}px, local ${la.y}px)`);
    }
    const rows = spec.pairs.map((p, j) => {
      const tol = p.tolerance ?? 2, diffs = [];
      if (!R[j] || !L[j]) return { label: p.label, missing: !R[j] ? 'reference' : 'local', pass: false };
      for (const k of Object.keys(R[j])) {
        const a = R[j][k], b = L[j][k], na = num(a), nb = num(b);
        const ok = na != null && nb != null ? Math.abs(na - nb) <= tol : (k === 'fontFamily' ? true : String(a) === String(b));
        if (!ok) diffs.push({ prop: k, reference: a, local: b });
      }
      return { label: p.label, pass: !diffs.length, diffs, reference: R[j], local: L[j] };
    });
    writeJson(path.join(outDir, `${vp.name}.json`), rows);
    const fails = rows.filter((r) => !r.pass);
    summary.push(`## ${vp.name}: ${rows.length - fails.length}/${rows.length} components match`);
    for (const f of fails) summary.push(f.missing ? `- ${f.label}: missing on ${f.missing}` : `- ${f.label}: ${f.diffs.map((d) => `${d.prop} ${d.reference} → ${d.local}`).join('; ')}`);
    summary.push('');
    console.log(`${vp.name}: ${rows.length - fails.length}/${rows.length}`);
  } catch (e) { summary.push(`## ${vp.name}: error ${e.message}`, ''); console.error(vp.name, e.message); }
  finally { await ref.context.close(); await loc.context.close(); }
}
await browser.close();
fs.writeFileSync(path.join(outDir, 'summary.md'), summary.join('\n'));
console.log(`-> qa/layout/${spec.name}/summary.md`);
