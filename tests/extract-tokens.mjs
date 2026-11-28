#!/usr/bin/env node
/** Lead tool: extract global design tokens from the reference (fonts, colours, containers, breakpoints). Writes reference/design-tokens.raw.json */
import path from 'node:path';
import { REF_DIR, VIEWPORTS, launch, newPage, gotoPolite, dismissOverlays, writeJson, sleep } from './lib/common.mjs';

const URL = process.argv[2] || 'https://reference.example/';
const browser = await launch();
const out = { url: URL, takenAt: new Date().toISOString(), viewports: {} };
for (const vp of VIEWPORTS.filter((v) => ['1440', '768', '390'].includes(v.name))) {
  const { page, context } = await newPage(browser, vp);
  await gotoPolite(page, URL); await dismissOverlays(page); await sleep(800);
  out.viewports[vp.name] = await page.evaluate(() => {
    const cs = (e) => getComputedStyle(e);
    const pick = (e) => { const c = cs(e); const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim().slice(0, 40), tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 60), family: c.fontFamily, size: c.fontSize, weight: c.fontWeight, lh: c.lineHeight, ls: c.letterSpacing, tt: c.textTransform, color: c.color, w: Math.round(r.width) }; };
    const colours = {}, fams = {}, sizes = {};
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const c = cs(e);
      if (e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
        fams[c.fontFamily] = (fams[c.fontFamily] || 0) + 1; colours['text ' + c.color] = (colours['text ' + c.color] || 0) + 1;
        const k = `${c.fontSize}/${c.lineHeight}/${c.fontWeight}/${c.letterSpacing}/${c.textTransform}`; sizes[k] = (sizes[k] || 0) + 1;
      }
      if (c.backgroundColor !== 'rgba(0, 0, 0, 0)') colours['bg ' + c.backgroundColor] = (colours['bg ' + c.backgroundColor] || 0) + 1;
      if (c.borderTopWidth !== '0px' && c.borderTopStyle !== 'none') colours['border ' + c.borderTopColor] = (colours['border ' + c.borderTopColor] || 0) + 1;
    }
    const top = (o, n = 15) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
    const containers = [...document.querySelectorAll('[class*="page-width"], [class*="container"], [class*="wrapper"]')].map((e) => { const r = e.getBoundingClientRect(); const c = cs(e); return { cls: String(e.className).slice(0, 50), w: Math.round(r.width), x: Math.round(r.x), maxW: c.maxWidth, pl: c.paddingLeft, pr: c.paddingRight }; }).filter((c) => c.w > 200).slice(0, 15);
    const mq = new Set();
    for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.media) mq.add(r.media.mediaText); } catch { /* cross-origin */ } }
    const vars = {}; const rs = cs(document.documentElement);
    for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.selectorText === ':root' || r.selectorText === 'body') for (const p of r.style) if (p.startsWith('--')) vars[p] = rs.getPropertyValue(p).trim(); } catch {} }
    const fontFaces = [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.style} ${f.status}`);
    return {
      body: pick(document.body), h: ['h1', 'h2', 'h3', 'h4'].map((t) => document.querySelector(t)).filter(Boolean).map(pick),
      buttons: [...document.querySelectorAll('button, .button, .btn, a[class*="button"]')].filter((e) => e.getBoundingClientRect().width).slice(0, 6).map((e) => ({ ...pick(e), bg: cs(e).backgroundColor, border: cs(e).border, pad: cs(e).padding, radius: cs(e).borderRadius, h: Math.round(e.getBoundingClientRect().height) })),
      families: top(fams), colours: top(colours, 25), textStyles: top(sizes, 25), containers, mediaQueries: [...mq].slice(0, 60), cssVars: vars, fontFaces: [...new Set(fontFaces)].slice(0, 30),
      theme: { name: window.Shopify?.theme?.name, schema: window.Shopify?.theme?.schema_name, version: window.Shopify?.theme?.schema_version },
    };
  });
  await context.close();
  console.log('done', vp.name);
}
await browser.close();
writeJson(path.join(REF_DIR, 'design-tokens.raw.json'), out);
