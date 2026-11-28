#!/usr/bin/env node
/**
 * Capture our theme (local preview or `shopify theme dev`) at the standard viewports, same conditions as capture-reference.
 *   node tests/capture-local.mjs --base http://localhost:9400 --path / --name home [--selector ".header"] [--viewports 1440,390] [--states tests/states/x.mjs]
 * Output: qa/local/<desktop|tablet|mobile>/<name>-<vp>.png, qa/local/geometry/<name>-<vp>.json (+ -console.json: errors, warnings, 4xx/5xx)
 */
import path from 'node:path';
import { QA_DIR, pickViewports, launch, newPage, gotoPolite, primeLazyContent, measureGeometry, stabilise, shoot, sleep, writeJson, parseArgs } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const base = String(args.base || process.env.THEME_URL || 'http://localhost:9400').replace(/\/$/, '');
const name = args.name || 'home';
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : null);
const states = args.states ? (await import(path.resolve(args.states))).default : null;
const OUT = path.join(QA_DIR, 'local');

const browser = await launch();
let issues = 0;
for (const vp of viewports) {
  const { page, context } = await newPage(browser, vp);
  const consoleLog = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleLog.push({ type: m.type(), text: m.text().slice(0, 300) }); });
  page.on('pageerror', (e) => consoleLog.push({ type: 'pageerror', text: String(e).slice(0, 300) }));
  page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) consoleLog.push({ type: 'http', text: `${r.status()} ${r.url()}` }); });
  try {
    await gotoPolite(page, base + (args.path || '/'), { settle: 600 });
    await primeLazyContent(page, 800);
    await stabilise(page);
    const clip = await shoot(page, path.join(OUT, vp.cls, `${name}-${vp.name}.png`), args.selector);
    const geo = { ...(await measureGeometry(page)), clip };
    writeJson(path.join(OUT, 'geometry', `${name}-${vp.name}.json`), geo);
    writeJson(path.join(OUT, 'geometry', `${name}-${vp.name}-console.json`), consoleLog);
    issues += consoleLog.length;
    const overflow = geo.scrollWidth > geo.viewport.w ? ` OVERFLOW ${geo.scrollWidth}>${geo.viewport.w}` : '';
    console.log(`local ${name} @${vp.name}${clip ? ` clip ${clip.w}x${clip.h}` : ` ${geo.docHeight}px`}, ${consoleLog.length} console issues${overflow}`);
    if (states) for (const st of states) {
      if (st.only && !st.only.includes(vp.name)) continue;
      try { await st.run(page, vp); await sleep(st.settle || 400); await shoot(page, path.join(OUT, 'interactions', `${name}-${st.name}-${vp.name}.png`), st.selector); if (st.reset) await st.reset(page); }
      catch (e) { console.warn(`  state ${st.name} failed: ${e.message}`); }
    }
  } catch (e) { console.error(`local ${name} @${vp.name} failed: ${e.message}`); process.exitCode = 1; }
  finally { await context.close(); }
}
await browser.close();
if (issues) console.log(`${issues} console/network issues; see qa/local/geometry/${name}-*-console.json`);
