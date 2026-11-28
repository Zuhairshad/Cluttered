#!/usr/bin/env node
/**
 * Integrated customer journey (lead-owned): runs the full storefront path across every agent's components.
 *   node tests/test-journey.mjs [--base http://localhost:9400] [--viewports 1440,390]
 * Desktop: home → mega menu → collection → sort → quick view (open/close) → predictive search → PDP → variant → ATC
 *          → drawer qty + → cart page → checkout submit target. Mobile: menu drawer → collection → PDP → ATC → drawer → cart.
 * Exit code 1 on any failure. Checkout itself is NOT exercised (hosted by Shopify; needs a real store).
 */
import { launch, newPage, pickViewports, parseArgs, sleep } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const base = String(args.base || 'http://localhost:9400').replace(/\/$/, '');
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : ['1440', '390']);
let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? '  ok  ' : '  FAIL'} ${msg}`); if (!cond) failures++; };
const visible = (page, sel) => page.locator(sel).filter({ visible: true }).first();

const browser = await launch();
for (const vp of viewports) {
  const { page, context } = await newPage(browser, vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  const mobile = vp.width <= 768;
  console.log(`@${vp.name}`);
  try {
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
    check(await page.locator('main h1, header h1').count() >= 1, 'home renders with a heading');

    if (!mobile) {
      const trigger = visible(page, '.header__menu [aria-expanded], .header__menu-link[aria-haspopup], [data-mega-trigger]');
      await trigger.click(); await sleep(450);
      check(await trigger.getAttribute('aria-expanded') === 'true', 'mega menu opens on click');
      await page.keyboard.press('Escape'); await sleep(400);
      check(await trigger.getAttribute('aria-expanded') !== 'true', 'Escape closes the mega menu');
    } else {
      await visible(page, '.header__icon--menu').click(); await sleep(600);
      const drawer = visible(page, '[role=dialog]');
      check(await drawer.count() === 1, 'mobile menu drawer opens');
      await page.keyboard.press('Escape'); await sleep(600);
      check(!(await page.locator('[role=dialog]').filter({ visible: true }).count()), 'Escape closes the menu drawer');
    }

    await page.goto(base + '/collections/all', { waitUntil: 'networkidle' });
    const cards = page.locator('[data-product-card]');
    check(await cards.count() >= 8, `collection shows product cards (${await cards.count()})`);
    const sort = visible(page, 'select[name=sort_by]');
    await sort.selectOption('price-ascending'); await sleep(1200);
    const prices = await page.locator('[data-product-card] .price').allTextContents();
    // The charged price is the last amount in the block (sale cards also contain the struck regular price).
    const nums = prices.slice(0, 8).map((t) => { const all = t.match(/[\d,]+\.\d{2}/g) || ['0']; return Number(all[all.length - 1].replace(/,/g, '')); });
    check(nums.every((n, i) => i === 0 || n >= nums[i - 1]) && /sort_by=price-ascending/.test(page.url()), 'sort by price applies and updates the URL');

    if (!mobile) {
      const card = page.locator('[data-product-card]').nth(1);
      await card.hover(); await sleep(300);
      const qv = card.locator('[data-quick-view-trigger]');
      await qv.click(); await sleep(1200);
      const modal = visible(page, '[role=dialog]');
      check(await modal.count() === 1 && await modal.locator('form[action*="/cart/add"]').count() >= 1, 'quick view opens with a product form');
      await page.keyboard.press('Escape'); await sleep(600);
      check(!(await page.locator('[role=dialog]').filter({ visible: true }).count()), 'Escape closes quick view');

      await visible(page, '.header__icon--search').click(); await sleep(400);
      const input = visible(page, '[data-predictive-search-input]');
      await input.fill('hoop'); await sleep(1200);
      const results = visible(page, '[data-predictive-search-results]');
      check((await results.innerText()).toLowerCase().includes('hoop'), 'predictive search returns matching products');
      await page.keyboard.press('Escape'); await sleep(300);
    }

    await page.goto(base + '/products/stacking-band', { waitUntil: 'networkidle' });
    const option = page.locator('.variant-picker label, .variant-picker button').filter({ visible: true }).nth(1);
    if (await option.count()) { await option.click(); await sleep(400); }
    check(/variant=/.test(page.url()), 'variant selection updates the URL');
    await visible(page, 'form[action*="/cart/add"] [type=submit]').click();
    const drawer = page.locator('[role=dialog]').filter({ visible: true }).first();
    await drawer.waitFor({ timeout: 6000 }).catch(() => {});
    check(await drawer.isVisible(), 'add to cart opens the cart drawer');
    let cart = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()));
    check(cart.item_count === 1, `server cart has 1 item (${cart.item_count})`);
    const plus = drawer.locator('button[name=plus], [data-qty-plus], button[aria-label*="ncrease" i]').first();
    if (await plus.count()) { await plus.click(); await sleep(1200); }
    cart = await page.evaluate(() => fetch('/cart.js').then((r) => r.json()));
    check(cart.item_count === 2, `drawer quantity + updates the server cart (${cart.item_count})`);

    await page.goto(base + '/cart', { waitUntil: 'networkidle' });
    check(await page.locator('main').getByText(/stacking band/i).count() > 0, 'cart page lists the line item');
    const checkout = page.locator('main [name=checkout], main a[href*="checkout"]').first();
    check(await checkout.count() === 1, 'cart page has a checkout control (hands off to Shopify /checkout)');
    check(errors.length === 0, `no console/page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  } catch (e) { check(false, `journey threw: ${e.message.split('\n')[0]}`); }
  finally { await context.close(); }
}
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : '\nall passed');
process.exit(failures ? 1 : 0);
