#!/usr/bin/env node
/**
 * Compare reference vs local captures of the same name: diff overlay, side-by-side, similarity, geometry checks.
 *   node tests/compare-screenshots.mjs --name home [--local-name home] [--viewports 1440,390] [--mask-media] [--tolerance 2]
 * Reads  reference/screenshots/<cls>/<name>-<vp>.png + reference/geometry/<name>-<vp>.json
 *        qa/local/<cls>/<local-name>-<vp>.png + qa/local/geometry/<local-name>-<vp>.json
 * Writes qa/diff/<name>/<vp>-diff.png, <vp>-side-by-side.png, <vp>-report.json, summary.md
 *
 * Similarity = 100 - pixel mismatch % over the compared area. With --mask-media, every image/video/iframe box from BOTH captures is
 * painted neutral grey in both images first (placeholder art differs by design); the masked share of the area is reported.
 * Ink similarity only counts pixels that are non-background in either image: report it next to similarity, because a
 * mostly-white page scores high on plain similarity even when empty. Geometry checks are the structural pass criterion. Numbers are measured, never estimated.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { QA_DIR, REF_DIR, pickViewports, parseArgs, readJson, writeJson, ensureDir } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.name) { console.error('Usage: --name <capture name> [--local-name <name>] [--mask-media]'); process.exit(1); }
const localName = args['local-name'] || args.name;
const tol = Number(args.tolerance || 2);
const outDir = ensureDir(path.join(QA_DIR, 'diff', args.name === localName ? args.name : `${args.name}__${localName}`));
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : null);

const readPng = (f) => PNG.sync.read(fs.readFileSync(f));
const loadGeo = (f) => (fs.existsSync(f) ? readJson(f) : null);
function fit(png, w, h) {
  const out = new PNG({ width: w, height: h }); out.data.fill(255);
  for (let y = 0; y < Math.min(h, png.height); y++) png.data.copy(out.data, (w * y) << 2, (png.width * y) << 2, (png.width * y + Math.min(w, png.width)) << 2);
  return out;
}
function paint(png, r, rgb = [200, 200, 200]) {
  let n = 0;
  for (let y = Math.max(0, r.y); y < Math.min(png.height, r.y + r.h); y++) for (let x = Math.max(0, r.x); x < Math.min(png.width, r.x + r.w); x++) {
    const i = (png.width * y + x) << 2; if (png.data[i + 3] !== 7) n++; png.data[i] = rgb[0]; png.data[i + 1] = rgb[1]; png.data[i + 2] = rgb[2]; png.data[i + 3] = 7;
  }
  return n;
}
function sideBySide(a, b) {
  const h = Math.max(a.height, b.height), gap = 16, w = a.width + gap + b.width;
  const out = new PNG({ width: w, height: h }); out.data.fill(230);
  const blit = (src, ox) => { for (let y = 0; y < src.height; y++) src.data.copy(out.data, (w * y + ox) << 2, (src.width * y) << 2, (src.width * (y + 1)) << 2); };
  blit(a, 0); blit(b, a.width + gap); return out;
}
const near = (a, b, t = tol) => a != null && b != null && Math.abs(a - b) <= t;
/** Media rects relative to the capture origin (page for full captures, the clip for component captures). */
const mediaRects = (geo) => (geo?.media || []).map((m) => ({ x: m.x - (geo.clip?.x || 0), y: m.y - (geo.clip?.y || 0), w: m.w, h: m.h }));

const summary = [`# Compare reference "${args.name}" vs local "${localName}"`, '', `Tolerance ${tol}px. Mask media: ${args['mask-media'] ? 'yes' : 'no'}.`, ''];
for (const vp of viewports) {
  const refPng = path.join(REF_DIR, 'screenshots', vp.cls, `${args.name}-${vp.name}.png`);
  const locPng = path.join(QA_DIR, 'local', vp.cls, `${localName}-${vp.name}.png`);
  if (!fs.existsSync(refPng) || !fs.existsSync(locPng)) { summary.push(`## ${vp.name}: missing ${!fs.existsSync(refPng) ? 'reference' : 'local'} capture`, ''); continue; }
  const r = loadGeo(path.join(REF_DIR, 'geometry', `${args.name}-${vp.name}.json`));
  const t = loadGeo(path.join(QA_DIR, 'local', 'geometry', `${localName}-${vp.name}.json`));
  const a = readPng(refPng), b = readPng(locPng);
  const w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
  const A = fit(a, w, h), B = fit(b, w, h), D = new PNG({ width: w, height: h });
  let masked = 0;
  if (args['mask-media']) for (const rect of [...mediaRects(r), ...mediaRects(t)]) { masked += paint(A, rect); paint(B, rect); }
  const mismatched = pixelmatch(A.data, B.data, D.data, w, h, { threshold: 0.12, includeAA: true });
  const compared = w * h - masked;
  // "Ink" = pixels that are not plain background in at least one image; a mostly-white page cannot score well on this by being empty.
  const isBg = (P, i) => P.data[i] > 215 && P.data[i + 1] > 215 && P.data[i + 2] > 215;
  let ink = 0;
  for (let i = 0; i < A.data.length; i += 4) if (A.data[i + 3] !== 7 && (!isBg(A, i) || !isBg(B, i))) ink++;
  fs.writeFileSync(path.join(outDir, `${vp.name}-diff.png`), PNG.sync.write(D));
  fs.writeFileSync(path.join(outDir, `${vp.name}-side-by-side.png`), PNG.sync.write(sideBySide(a, b)));
  const report = { viewport: vp.name, size: { reference: [a.width, a.height], local: [b.width, b.height] }, maskedPct: +((masked / (w * h)) * 100).toFixed(2),
    similarityPct: +(100 - (mismatched / Math.max(1, compared)) * 100).toFixed(2), inkSimilarityPct: +(100 - (Math.min(mismatched, ink) / Math.max(1, ink)) * 100).toFixed(2), checks: [] };
  const check = (label, rv, tv, t2 = tol) => report.checks.push({ label, reference: rv, local: tv, pass: near(rv, tv, t2) });
  check('capture width', a.width, b.width, 0);
  check('capture height', a.height, b.height, Math.max(4, Math.round(a.height * 0.02)));
  if (r && t && !r.clip && !t.clip) {
    check('header height', r.header?.h, t.header?.h);
    check('content width', r.contentWidth, t.contentWidth, 8);
    ['h1', 'h2', 'h3', 'p', 'a', 'button'].forEach((k) => { if (r.type[k] && t.type[k]) { check(`${k} font-size`, r.type[k].size, t.type[k].size, 0); check(`${k} line-height`, r.type[k].lh, t.type[k].lh, 1); } });
    const n = Math.min(r.sections.length, t.sections.length, 20);
    for (let i = 0; i < n; i++) { check(`section ${i + 1} top`, r.sections[i].y, t.sections[i].y, 8); check(`section ${i + 1} height`, r.sections[i].h, t.sections[i].h, 8); }
    if (r.sections.length !== t.sections.length) report.checks.push({ label: 'section count', reference: r.sections.length, local: t.sections.length, pass: false });
    report.localOverflow = t.scrollWidth > t.viewport.w;
  }
  writeJson(path.join(outDir, `${vp.name}-report.json`), report);
  const fails = report.checks.filter((c) => !c.pass);
  summary.push(`## ${vp.name}: similarity ${report.similarityPct}% | ink similarity ${report.inkSimilarityPct}% (masked ${report.maskedPct}%) | geometry ${report.checks.length - fails.length}/${report.checks.length}${report.localOverflow ? ' | LOCAL HORIZONTAL OVERFLOW' : ''}`);
  fails.forEach((c) => summary.push(`- FAIL ${c.label}: reference ${c.reference} vs local ${c.local}`));
  summary.push('');
  console.log(`${vp.name}: ${report.similarityPct}% similar, ink ${report.inkSimilarityPct}%, ${fails.length} geometry fails`);
}
fs.writeFileSync(path.join(outDir, 'summary.md'), summary.join('\n'));
console.log(`-> ${path.relative(process.cwd(), outDir)}/summary.md`);
