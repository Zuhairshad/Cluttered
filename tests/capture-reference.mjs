#!/usr/bin/env node
/**
 * Capture the reference site at the standard viewports (full page or one component).
 *   node tests/capture-reference.mjs --url https://reference.example/ --name home [--selector "header"] [--viewports 1440,390] [--states tests/states/x.mjs]
 * Output: reference/screenshots/<desktop|tablet|mobile>/<name>-<vp>.png and reference/geometry/<name>-<vp>.json
 * Politeness: one browser, MIN_DELAY_MS between loads (default 5s), 90s backoff on 429, blocked pages are never saved.
 */
import path from 'node:path';
import { REF_DIR, pickViewports, launch, newPage, gotoPolite, dismissOverlays, primeLazyContent, measureGeometry, stabilise, shoot, isBlocked, sleep, MIN_DELAY_MS, writeJson, parseArgs, slug } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.url) { console.error('Missing --url'); process.exit(1); }
const name = args.name || slug(new URL(args.url).pathname) || 'home';
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : null);
const states = args.states ? (await import(path.resolve(args.states))).default : null;

const browser = await launch();
const log = { url: args.url, selector: args.selector || null, captured: [], skipped: [], startedAt: new Date().toISOString() };
let first = true;
for (const vp of viewports) {
  const { page, context } = await newPage(browser, vp);
  try {
    if (!first) await sleep(MIN_DELAY_MS); first = false;
    let res = await gotoPolite(page, args.url);
    if (res && res.status() === 429) { console.warn(`429 at ${vp.name}, backing off 90s`); await sleep(90000); res = await gotoPolite(page, args.url); }
    if (await isBlocked(page)) { log.skipped.push({ viewport: vp.name, reason: `blocked (${page._lastStatus})` }); continue; }
    await dismissOverlays(page);
    await primeLazyContent(page);
    await stabilise(page);
    const file = path.join(REF_DIR, 'screenshots', vp.cls, `${name}-${vp.name}.png`);
    const clip = await shoot(page, file, args.selector);
    const geo = { ...(await measureGeometry(page)), clip };
    writeJson(path.join(REF_DIR, 'geometry', `${name}-${vp.name}.json`), geo);
    log.captured.push({ viewport: vp.name, file: path.relative(REF_DIR, file) });
    console.log(`ref ${name} @${vp.name}${clip ? ` clip ${clip.w}x${clip.h}` : ` ${geo.docHeight}px`}`);
    if (states) for (const st of states) {
      if (st.only && !st.only.includes(vp.name)) continue;
      try { await st.run(page, vp); await sleep(st.settle || 600); await shoot(page, path.join(REF_DIR, 'interactions', `${name}-${st.name}-${vp.name}.png`), st.selector); if (st.reset) await st.reset(page); }
      catch (e) { log.skipped.push({ viewport: vp.name, state: st.name, reason: String(e.message).slice(0, 200) }); }
    }
  } catch (e) { log.skipped.push({ viewport: vp.name, reason: String(e.message).slice(0, 200) }); console.error(`error ${vp.name}: ${e.message}`); }
  finally { await context.close(); }
}
await browser.close();
writeJson(path.join(REF_DIR, 'geometry', `${name}-capture-log.json`), { ...log, finishedAt: new Date().toISOString() });
console.log(`done: ${log.captured.length} captured, ${log.skipped.length} skipped`);
