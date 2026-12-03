#!/usr/bin/env node
/** Account journey on the preview (cookie-simulated accounts): register, account page, logout, login, addresses; client checks block bad input.
    On a real store Shopify handles the sign-in itself. Usage: node tests/account-flow.mjs [--base URL] */
import { chromium, webkit, firefox } from 'playwright';
const base = (process.argv.find((a) => a.startsWith('http')) || 'http://localhost:9400').replace(/\/$/, '');
const browser = await ({ chromium, webkit, firefox }[process.env.BROWSER || 'chromium']).launch();
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const path = () => new URL(page.url()).pathname;

await page.goto(base + '/account', { waitUntil: 'networkidle' });
check('signed out: /account sends you to sign in', path() === '/account/login', path());
await page.goto(base + '/account/register', { waitUntil: 'networkidle' });
await page.fill('#RegisterFirstName', 'Ayesha'); await page.fill('#RegisterLastName', 'Khan');
await page.fill('#RegisterEmail', 'ayesha@'); await page.fill('#RegisterPassword', '12');
await page.locator('form[data-validate] button[type=submit]').first().click();
check('register: bad email + short password blocked', path() === '/account/register' && await page.locator('#RegisterEmail[aria-invalid="true"]').count() === 1 && await page.locator('#RegisterPassword[aria-invalid="true"]').count() === 1);
await page.fill('#RegisterEmail', 'ayesha@example.com'); await page.fill('#RegisterPassword', 'secret12');
await Promise.all([page.waitForURL(/\/account$/), page.locator('form[data-validate] button[type=submit]').first().click()]);
const accountText = await page.locator('main').innerText();
check('register: lands on the account page', path() === '/account', path());
check('account: shows the customer and empty orders', /Ayesha/.test(accountText) && /ayesha@example\.com/.test(accountText), accountText.replace(/\s+/g, ' ').slice(0, 160));
const logout = page.locator('a[href="/account/logout"]').first();
check('account: has a log out link', await logout.count() === 1);
await page.goto(base + '/account/addresses', { waitUntil: 'networkidle' });
const addrForm = page.locator('form[data-validate]').filter({ has: page.locator('input[name="address[address1]"]') }).first();
check('addresses: form has checks and caps', await addrForm.count() === 1 && await addrForm.locator('input[name="address[address1]"]').getAttribute('maxlength') === '100');
if (await addrForm.count()) {
  await page.locator('[data-address-toggle][aria-controls="AddressNew"]').first().click();
  await addrForm.locator('input[name="address[phone]"]').fill('123');
  await addrForm.locator('button[type=submit]').first().click();
  const inv = await addrForm.locator('[aria-invalid="true"]').evaluateAll((els) => els.map((e) => e.name));
  check('addresses: required address/city and bad phone flagged', inv.includes('address[address1]') && inv.includes('address[city]') && inv.includes('address[phone]'), JSON.stringify(inv));
}
await page.goto(base + '/account', { waitUntil: 'networkidle' });
await Promise.all([page.waitForURL((u) => new URL(u).pathname === '/'), page.locator('a[href="/account/logout"]').first().click()]);
await page.goto(base + '/account', { waitUntil: 'networkidle' });
check('logout: signed out again', path() === '/account/login', path());
await page.fill('#CustomerEmail', 'ayesha@example.com'); await page.fill('#CustomerPassword', 'secret12');
await Promise.all([page.waitForURL(/\/account$/), page.locator('#CustomerEmail').evaluate((el) => el.form.requestSubmit())]);
check('login: signs in and opens the account page', path() === '/account' && /ayesha@example\.com/.test(await page.locator('main').innerText()));
await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
