#!/usr/bin/env node
/**
 * C4 integration checks: product-form inside C3's quick view, and a keyboard + reduced-motion pass on gallery zoom.
 *   node tests/commerce-quickview-zoom.mjs --base http://localhost:9403
 * Quick view (1440): card → modal loads <product-info> (?view=quick-view), variant change keeps the URL, price refresh works,
 *   PDP-only chrome hidden, ATC → modal closes, drawer opens with focus inside and a single scroll lock, Escape releases all.
 * Zoom (1440 + 390, reduced motion and normal): keyboard-only open, focus inside, arrows change image, Tab stays inside,
 *   Escape closes and returns focus to the zoom button; reduced motion closes without delay. Exit 1 on failure.
 */
import { launch, parseArgs } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const base = String(args.base || 'http://localhost:9403').replace(/\/$/, '');
const browser = await launch();
let failures = 0;
const check = (cond, label) => { console.log(`${cond ? '  ok ' : '  FAIL'} ${label}`); if (!cond) failures++; };
const watch = (page) => { const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); }); return errs; };

/* ---------------- quick view ---------------- */
{
  console.log('\nquick view @1440');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errs = watch(page);
  await page.request.post(`${base}/cart/clear.js`);
  await page.goto(`${base}/collections/all`, { waitUntil: 'networkidle' });
  const card = page.locator('[data-quick-view-trigger][data-product-url$="/products/stacking-band"]').first();
  await card.scrollIntoViewIfNeeded();
  await card.locator('xpath=ancestor::*[contains(@class,"product-card")][1]').hover();
  await card.click();
  await page.waitForFunction(() => document.querySelector('[data-quick-view] product-info')?.dataset.ready === 'true', null, { timeout: 8000 }).catch(() => {});
  const urlBefore = page.url();
  const qv = await page.evaluate(() => {
    const root = document.querySelector('[data-quick-view] product-info');
    const vis = (s) => { const e = root?.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; };
    return { loaded: !!root, inModal: root?.inModal, breadcrumb: vis('[data-pdp-only] .breadcrumb, .pdp__breadcrumb'), share: vis('.pdp__share'), sticky: !!root?.querySelector('[data-sticky-atc]'), zoom: !!root?.querySelector('[data-zoom-open]'), form: !!root?.querySelector('[data-product-form][data-context]') };
  });
  check(qv.loaded && qv.inModal, 'quick view loads <product-info> in modal mode');
  check(!qv.breadcrumb && !qv.share && !qv.sticky, 'PDP-only chrome hidden (breadcrumb, share, sticky)');
  await page.locator('[data-quick-view] label:text-is("Silver")').click();
  await page.locator('[data-quick-view] label:text-is("7")').click();
  await page.waitForTimeout(700);
  const sel = await page.evaluate(() => ({ id: document.querySelector('[data-quick-view] [data-variant-id]').value, label: document.querySelector('[data-quick-view] [data-add-label]').textContent.trim(), price: document.querySelector('[data-quick-view] [data-pdp-price]').textContent.trim() }));
  check(page.url() === urlBefore, 'variant change in the modal leaves the page URL alone');
  check(/add to cart/i.test(sel.label) && sel.id && sel.price, `variant selected in modal (id ${sel.id}, ${sel.price})`);
  await page.locator('[data-quick-view] [data-add-button]').click();
  await page.waitForFunction(() => document.querySelector('cart-drawer')?.classList.contains('is-open'), null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(700);
  const after = await page.evaluate(() => ({
    qvHidden: document.querySelector('[data-quick-view]').hidden || !document.querySelector('[data-quick-view]').classList.contains('is-open'),
    drawerOpen: document.querySelector('cart-drawer').classList.contains('is-open'),
    focusInDrawer: document.querySelector('cart-drawer').contains(document.activeElement),
    lines: document.querySelectorAll('cart-drawer [data-cart-item]').length,
    locked: document.body.classList.contains('overflow-hidden'),
  }));
  check(after.qvHidden && after.drawerOpen && after.lines === 1, 'ATC in quick view closes the modal and opens the drawer with the line');
  check(after.focusInDrawer, 'focus ends inside the cart drawer');
  check(after.locked, 'page scroll still locked while the drawer is open');
  await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.querySelector('cart-drawer').contains(document.activeElement)), 'Tab stays trapped in the drawer');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  check(await page.evaluate(() => !document.body.classList.contains('overflow-hidden') && !document.querySelector('cart-drawer').classList.contains('is-open')), 'Escape closes the drawer and releases the scroll lock');
  // Escape on the modal itself
  await card.locator('xpath=ancestor::*[contains(@class,"product-card")][1]').hover();
  await card.click();
  await page.waitForFunction(() => document.querySelector('[data-quick-view] product-info')?.dataset.ready === 'true', null, { timeout: 8000 }).catch(() => {});
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  check(await page.evaluate(() => (document.querySelector('[data-quick-view]').hidden || !document.querySelector('[data-quick-view]').classList.contains('is-open')) && !document.body.classList.contains('overflow-hidden')), 'Escape closes the quick view and releases the scroll lock');
  check(errs.length === 0, `no console/page errors${errs.length ? `: ${errs.slice(0, 2).join(' | ')}` : ''}`);
  await context.close();
}

/* ---------------- zoom: keyboard + reduced motion ---------------- */
for (const [w, h, reduced] of [[1440, 900, true], [1440, 900, false], [390, 844, true]]) {
  console.log(`\nzoom @${w} ${reduced ? 'reduced-motion' : 'motion'}`);
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: w < 769, ...(process.env.BROWSER === 'firefox' ? {} : { isMobile: w < 769 }) });
  const page = await context.newPage();
  const errs = watch(page);
  await page.goto(`${base}/products/stacking-band`, { waitUntil: 'networkidle' });
  // keyboard-only: tab until the active slide's zoom button is focused
  // start just before the gallery (skip header/mega links), then use real Tab presses
  await page.evaluate(() => { const v = document.querySelector('[data-gallery]'); const s = document.createElement('button'); s.id = 'TabStart'; s.textContent = 'start'; v.before(s); s.focus(); });
  let reached = false;
  for (let i = 0; i < 20 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => document.activeElement?.matches('[data-slide].is-active [data-zoom-open]'));
  }
  check(reached, 'zoom button reachable with Tab (only the active slide)');
  const offscreenZoom = await page.evaluate(() => [...document.querySelectorAll('[data-slide]:not(.is-active) [data-zoom-open]')].filter((b) => !b.closest('[inert]')).length);
  check(offscreenZoom === 0, `inactive slides are inert (${offscreenZoom} reachable off-screen zoom buttons)`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(reduced ? 50 : 450);
  const opened = await page.evaluate(() => { const d = document.querySelector('[data-zoom-dialog]'); return { open: d.open, focusIn: d.contains(document.activeElement), opacity: getComputedStyle(d).opacity, dur: getComputedStyle(d).transitionDuration }; });
  check(opened.open && opened.focusIn, `Enter opens zoom with focus inside (${opened.opacity}, transition ${opened.dur})`);
  if (reduced) check(parseFloat(opened.dur) < 0.01, 'reduced motion: no zoom transition');
  if (w >= 769) {
    const before = await page.evaluate(() => Math.round(document.querySelector('[data-zoom-track]').scrollLeft));
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(reduced ? 80 : 500);
    const afterArrow = await page.evaluate(() => Math.round(document.querySelector('[data-zoom-track]').scrollLeft));
    check(afterArrow > before, `ArrowRight moves to the next image (${before} → ${afterArrow})`);
  }
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.querySelector('[data-zoom-dialog]').contains(document.activeElement)), 'Tab stays inside the zoom dialog');
  const t0 = Date.now();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[data-zoom-dialog]').open, null, { timeout: 2000 }).catch(() => {});
  const closeMs = Date.now() - t0;
  const closed = await page.evaluate(() => ({ open: document.querySelector('[data-zoom-dialog]').open, focusZoomBtn: document.activeElement?.matches('[data-zoom-open]'), locked: document.body.classList.contains('overflow-hidden') }));
  check(!closed.open && !closed.locked, 'Escape closes zoom and unlocks scroll');
  check(closed.focusZoomBtn, 'focus returns to a zoom button');
  if (reduced) check(closeMs < 150, `reduced motion: close is immediate (${closeMs}ms)`);
  check(errs.length === 0, `no console/page errors${errs.length ? `: ${errs.slice(0, 2).join(' | ')}` : ''}`);
  await context.close();
}

await browser.close();
console.log(failures ? `\n${failures} failure(s)` : '\nall passed');
process.exit(failures ? 1 : 0);
