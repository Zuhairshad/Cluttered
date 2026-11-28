#!/usr/bin/env node
/**
 * PDP behaviour tests (C4). Runs against the local preview.
 *   node tests/commerce-pdp.mjs --base http://localhost:9403 [--viewports 1440,390]
 * Covers: variant selection (URL, hidden id, price, sold-out tiles, button states), gallery thumbs/dots/zoom,
 * accordion, add to cart (/cart/add.js + cart:updated + cart:open), sticky ATC, error state. Exit code 1 on failure.
 */
import { pickViewports, launch, newPage, parseArgs } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const base = String(args.base || 'http://localhost:9403').replace(/\/$/, '');
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : ['1440', '390']);
const browser = await launch();
let failures = 0;
const check = (cond, label) => { console.log(`${cond ? '  ok ' : '  FAIL'} ${label}`); if (!cond) failures++; };

for (const vp of viewports) {
  const mobile = vp.width <= 768;
  console.log(`\n@${vp.name}`);
  const { page, context } = await newPage(browser, vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.request.post(`${base}/cart/clear.js`);

  // --- multi-option product with a sold-out combination (Silver / 8)
  await page.goto(`${base}/products/stacking-band`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('product-info')?.dataset.ready === 'true');
  const priceBefore = await page.textContent('[data-pdp-price]');
  await page.click('label:text-is("Silver")');
  await page.click('label:text-is("8")');
  await page.waitForTimeout(400);
  const state = await page.evaluate(() => ({
    url: location.search, id: document.querySelector('[data-variant-id]').value,
    disabled: document.querySelector('[data-add-button]').disabled, label: document.querySelector('[data-add-label]').textContent.trim(),
    buyNowHidden: document.querySelector('[data-buy-now]')?.classList.contains('is-hidden') ?? true,
    eightStruck: document.querySelector('label.variant-picker__tile:not(.is-unavailable)')?.textContent,
    unavailable: [...document.querySelectorAll('.variant-picker__tile.is-unavailable')].map((l) => l.textContent.trim()),
  }));
  check(/variant=\d+/.test(state.url), 'URL gets ?variant= after selection');
  check(state.disabled && /out of stock/i.test(state.label), `sold-out combination disables the button ("${state.label}")`);
  check(state.buyNowHidden, 'Buy it now hidden for sold-out variant');
  check(state.unavailable.some((t) => t.startsWith('8')), `size 8 tile marked unavailable with Silver (${state.unavailable.join(',')})`);
  await page.click('label:text-is("7")');
  await page.waitForTimeout(500);
  const ok7 = await page.evaluate(() => ({ disabled: document.querySelector('[data-add-button]').disabled, label: document.querySelector('[data-add-label]').textContent.trim(), price: document.querySelector('[data-pdp-price]').textContent.trim() }));
  check(!ok7.disabled && /add to cart/i.test(ok7.label), 'available combination re-enables Add to cart');
  check(ok7.price.length > 0 && priceBefore.trim().length > 0, `price block present after section refresh (${ok7.price})`);

  // --- gallery
  if (!mobile) {
    await page.click('[data-thumb][data-index="2"]');
    await page.waitForTimeout(800);
    const g = await page.evaluate(() => ({ active: document.querySelector('[data-slide].is-active')?.dataset.index, thumb: document.querySelector('[data-thumb].is-active')?.dataset.index, left: document.querySelector('[data-viewport]').scrollLeft, w: document.querySelector('[data-viewport]').clientWidth }));
    check(g.active === '2' && g.thumb === '2' && Math.abs(g.left - 2 * g.w) < 2, `thumb click moves the slider to image 3 (${g.left}/${2 * g.w})`);
  } else {
    await page.evaluate(() => { const v = document.querySelector('[data-viewport]'); v.scrollTo({ left: v.clientWidth, behavior: 'instant' }); });
    await page.waitForTimeout(400);
    const d = await page.evaluate(() => document.querySelector('[data-dot].is-active')?.dataset.index);
    check(d === '1', 'swiping the slider updates the active dot');
  }
  await page.locator('[data-slide].is-active [data-zoom-open]').click();
  await page.waitForTimeout(450);
  check(await page.evaluate(() => document.querySelector('[data-zoom-dialog]').open), 'zoom dialog opens');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  check(await page.evaluate(() => !document.querySelector('[data-zoom-dialog]').open && !document.body.classList.contains('overflow-hidden')), 'Escape closes zoom and unlocks scroll');

  // --- accordion
  const trigger = page.locator('[data-accordion-trigger]').first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await page.waitForTimeout(450);
  const acc = await page.evaluate(() => { const p = document.querySelector('[data-accordion-panel]'); return { exp: document.querySelector('[data-accordion-trigger]').getAttribute('aria-expanded'), h: p.getBoundingClientRect().height, hidden: p.hidden }; });
  check(acc.exp === 'true' && acc.h > 20 && !acc.hidden, `accordion opens (height ${Math.round(acc.h)})`);
  await trigger.click();
  await page.waitForTimeout(450);
  check(await page.evaluate(() => document.querySelector('[data-accordion-panel]').hidden), 'accordion closes');

  // --- add to cart
  await page.evaluate(() => {
    window.__events = [];
    for (const n of ['cart:updated', 'cart:open']) document.addEventListener(n, (e) => window.__events.push({ n, src: e.detail?.source, count: e.detail?.cart?.item_count }));
  });
  await page.evaluate(() => scrollTo(0, 0));
  const addReq = page.waitForRequest((r) => r.url().includes('/cart/add.js'));
  await page.click('[data-add-button]');
  const req = await addReq;
  await page.waitForFunction(() => window.__events.length >= 2, null, { timeout: 5000 }).catch(() => {});
  const ev = await page.evaluate(() => window.__events);
  const body = JSON.parse(req.postData() || '{}');
  check(Array.isArray(body.items) && body.items[0].quantity === 1, 'POST /cart/add.js with items[{id,quantity:1}]');
  check(ev[0]?.n === 'cart:updated' && ev[0]?.src === 'product-form' && ev[0]?.count >= 1, 'cart:updated fired with cart + source');
  check(ev[1]?.n === 'cart:open', 'cart:open fired after cart:updated');

  // --- sold-out product
  await page.goto(`${base}/products/coin-pendant`, { waitUntil: 'networkidle' });
  const so = await page.evaluate(() => ({ d: document.querySelector('[data-add-button]').disabled, t: document.querySelector('[data-add-label]').textContent.trim(), bn: document.querySelector('[data-buy-now]')?.classList.contains('is-hidden') ?? true }));
  check(so.d && /out of stock/i.test(so.t) && so.bn, 'sold-out product: disabled "Out of stock", no Buy it now');


  // --- first variant sold out (fixture initial-bracelet): no preselection, "Choose a letter", From price, sale variant
  await page.goto(`${base}/products/initial-bracelet`, { waitUntil: 'networkidle' });
  const ch = await page.evaluate(() => ({ label: document.querySelector('[data-add-label]').textContent.trim(), disabled: document.querySelector('[data-add-button]').disabled, buyNow: document.querySelector('[data-buy-now]')?.classList.contains('is-hidden') ?? true, checked: document.querySelectorAll('[data-option-value]:checked').length, price: document.querySelector('[data-pdp-price]').textContent.trim(), op: getComputedStyle(document.querySelector('[data-add-button]')).opacity }));
  check(ch.label === 'Choose a letter' && ch.disabled && ch.buyNow && ch.checked === 0, `no preselection: "${ch.label}" (exact case), disabled, no Buy it now`);
  check(/^From /.test(ch.price) && ch.op === '0.55', `From price (${ch.price}) and disabled opacity .55 (${ch.op})`);
  const tile = await page.evaluate(() => { const r = [...document.querySelectorAll('.variant-picker__tile')].find((l) => l.textContent.trim().startsWith('B')).getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; });
  check(Math.abs(tile[1] - (mobile ? 32 : 33.6)) <= 1, `tile height ${tile[1]} (reference ${mobile ? 32 : 33.6})`);
  await page.click('label.variant-picker__tile:text-is("M")');
  await page.waitForTimeout(600);
  const sale = await page.evaluate(() => ({ compare: document.querySelector('[data-pdp-price] .price__compare')?.textContent.trim(), sale: document.querySelector('[data-pdp-price] .price__sale')?.textContent.trim(), label: document.querySelector('[data-add-label]').textContent.trim() }));
  check(/4,800/.test(sale.compare || '') && /4,000/.test(sale.sale || '') && /add to cart/i.test(sale.label), `sale variant shows compare + sale (${sale.compare} → ${sale.sale})`);
  await page.click('label.variant-picker__tile:has-text("A")');
  await page.waitForTimeout(400);
  check(/out of stock/i.test(await page.textContent('[data-add-label]')), 'selecting the sold-out letter shows Out of stock');

  // --- sticky ATC (mobile only)
  if (mobile) {
    await page.goto(`${base}/products/stacking-band`, { waitUntil: 'networkidle' });
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-add-button]').getBoundingClientRect().bottom + scrollY + 400));
    await page.waitForTimeout(500);
    check(await page.evaluate(() => document.querySelector('[data-sticky-atc]').classList.contains('is-visible')), 'sticky ATC appears after scrolling past the button');
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
  }

  check(errors.length === 0, `no console/page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await context.close();
}
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : '\nall passed');
process.exit(failures ? 1 : 0);
