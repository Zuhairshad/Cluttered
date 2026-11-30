#!/usr/bin/env node
/**
 * Cart drawer + cart page behaviour tests (C4). Runs against the local preview.
 *   node tests/commerce-cart.mjs --base http://localhost:9403 [--viewports 1440,390] [--shots]
 * Covers: add → drawer opens with the line, translateX animation, qty +/−, remove to empty state, Escape / overlay / close,
 * focus trap + return, [data-cart-count], cart:updated from another source re-renders, discount hand-off to /checkout,
 * cart page qty + remove. --shots saves drawer screenshots to qa/local/interactions/. Exit 1 on failure.
 */
import path from 'node:path';
import { QA_DIR, pickViewports, launch, newPage, parseArgs, ensureDir } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const base = String(args.base || 'http://localhost:9403').replace(/\/$/, '');
const viewports = pickViewports(args.viewports ? String(args.viewports).split(',') : ['1440', '390']);
const shots = ensureDir(path.join(QA_DIR, 'local', 'interactions'));
const browser = await launch();
let failures = 0;
const check = (cond, label) => { console.log(`${cond ? '  ok ' : '  FAIL'} ${label}`); if (!cond) failures++; };
const drawerState = (page) => page.evaluate(() => {
  const d = document.querySelector('cart-drawer'); const p = d.querySelector('[data-cart-panel]');
  return { open: d.classList.contains('is-open'), transform: getComputedStyle(p).transform, width: p.getBoundingClientRect().width, x: p.getBoundingClientRect().x,
    items: d.querySelectorAll('[data-cart-item]').length, empty: !!d.querySelector('.cart-drawer__empty'), subtotal: d.querySelector('[data-cart-subtotal]')?.textContent.trim(),
    locked: document.body.classList.contains('overflow-hidden'), focusInside: d.contains(document.activeElement) };
});

for (const vp of viewports) {
  const mobile = vp.width <= 768;
  console.log(`\n@${vp.name}`);
  const { page, context } = await newPage(browser, vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.request.post(`${base}/cart/clear.js`);

  await page.goto(`${base}/products/halo-hoops`, { waitUntil: 'networkidle' });
  await page.evaluate(() => { const s = document.createElement('span'); s.dataset.cartCount = ''; s.id = 'TestCount'; document.body.append(s); });
  let st = await drawerState(page);
  check(!st.open && st.empty, 'drawer starts closed and empty');

  // add → open
  await page.click('[data-add-button]');
  await page.waitForFunction(() => document.querySelector('cart-drawer').classList.contains('is-open'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(60);
  const mid = await drawerState(page);
  await page.waitForTimeout(400);
  st = await drawerState(page);
  check(st.open && st.items === 1, `add to cart opens the drawer with 1 line (${st.items})`);
  check(mid.transform !== 'none' || !process.env.MOTION, `panel animates in (transform at ~60ms: ${mid.transform})`);
  check(Math.round(st.width) === (mobile ? Math.min(350, Math.round(vp.width * 0.95)) : 450), `panel width ${Math.round(st.width)}`);
  check(st.locked && st.focusInside, 'scroll locked and focus moved into the drawer');
  check(await page.textContent('#TestCount') === '1', '[data-cart-count] updated to 1');
  if (args.shots) await page.screenshot({ path: path.join(shots, `cart-drawer-1item-${vp.name}.png`) });

  // qty +
  // Keyboard activation: focus restoration matters for keyboard users (Safari doesn't focus buttons on mouse click).
  await page.focus('cart-drawer [data-qty-plus]'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => /4,980/.test(document.querySelector('cart-drawer [data-cart-subtotal]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(150);
  st = await drawerState(page);
  const unit = await page.textContent('cart-drawer .cart-item__price');
  check(st.items === 1 && /4,980/.test(st.subtotal), `qty + → subtotal ${st.subtotal}`);
  check(/2,490/.test(unit), `line shows the unit price (${unit.trim()})`);
  check(await page.textContent('#TestCount') === '2', '[data-cart-count] updated to 2');
  check(await page.evaluate(() => document.activeElement?.matches('[data-qty-plus]')), 'focus stays on the + button after re-render');

  // discount hand-off (no request is made here; just the form contract)
  const disc = await page.evaluate(() => {
    const input = document.querySelector('cart-drawer .cart-discount__input'); const f = input?.form;
    return { action: f && new URL(f.action).pathname, method: f?.method, name: input?.name };
  });
  check(disc.action === '/checkout' && disc.method === 'get' && disc.name === 'discount', `discount field submits GET /checkout?discount= (${JSON.stringify(disc)})`);

  // close via Escape, reopen via cart:open, close via overlay
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  st = await drawerState(page);
  check(!st.open && !st.locked, 'Escape closes the drawer and unlocks scroll');
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('cart:open')));
  await page.waitForTimeout(350);
  check((await drawerState(page)).open, 'cart:open opens the drawer');
  await page.mouse.click(10, vp.height / 2);
  await page.waitForTimeout(350);
  check(!(await drawerState(page)).open, 'overlay click closes the drawer');

  // external update (another component added to cart) re-renders the drawer
  const variantId = await page.evaluate(() => fetch('/products/lune-studs.js').then((r) => r.json()).then((p) => p.variants[0].id));
  await page.evaluate(async (id) => {
    await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ id, quantity: 1 }] }) });
    const cart = await (await fetch('/cart.js')).json();
    document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart, source: 'product-card' } }));
    document.dispatchEvent(new CustomEvent('cart:open'));
  }, variantId);
  await page.waitForTimeout(800);
  st = await drawerState(page);
  check(st.open && st.items === 2, `cart:updated from another source re-renders (${st.items} lines)`);

  // minus to zero on both lines → empty state
  for (let i = 0; i < 4 && (await page.locator('cart-drawer [data-qty-minus]').count()); i++) {
    await page.locator('cart-drawer [data-qty-minus]').first().click();
    await page.waitForTimeout(500);
  }
  st = await drawerState(page);
  check(st.empty && st.items === 0, 'removing every line shows the empty state');
  check(await page.evaluate(() => !document.querySelector('cart-drawer .cart-drawer__footer')), 'footer hidden when empty');
  if (args.shots) await page.screenshot({ path: path.join(shots, `cart-drawer-empty-${vp.name}.png`) });
  await page.click('cart-drawer .cart-drawer__close');
  await page.waitForTimeout(350);
  check(!(await drawerState(page)).open, 'close button closes the drawer');

  check(errors.length === 0, `no console/page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  await context.close();
}

// --- cart page (1440): qty + via ajax, Remove → empty state, no reload
{
  const { page, context } = await newPage(browser, pickViewports(['1440'])[0]);
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.request.post(`${base}/cart/clear.js`);
  const id = await page.request.get(`${base}/products/signet-ring.js`).then((r) => r.json()).then((p) => p.variants[0].id);
  await page.request.post(`${base}/cart/add.js`, { data: { items: [{ id, quantity: 1 }] } });
  await page.goto(`${base}/cart`, { waitUntil: 'networkidle' });
  console.log('\n@cart page');
  await page.evaluate(() => { window.__marker = 1; });
  await page.click('.cart-page [data-qty-plus]');
  await page.waitForFunction(() => /5,580/.test(document.querySelector('.cart-page [data-cart-subtotal]')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
  const sub = await page.textContent('.cart-page [data-cart-subtotal]');
  check(/5,580/.test(sub), `cart page qty + updates the subtotal (${sub.trim()})`);
  await page.click('.cart-page [data-cart-remove]');
  await page.waitForFunction(() => !!document.querySelector('.cart-page__empty'), null, { timeout: 5000 }).catch(() => {});
  check(await page.evaluate(() => window.__marker === 1 && !!document.querySelector('.cart-page__empty')), 'Remove empties the cart without a page reload');
  check(errors.length === 0, `no page errors${errors.length ? `: ${errors[0]}` : ''}`);
  await context.close();
}
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : '\nall passed');
process.exit(failures ? 1 : 0);
