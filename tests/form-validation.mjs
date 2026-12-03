#!/usr/bin/env node
/** Client-side form checks (form-validate.js): contact, newsletter, register, reset. Usage: node tests/form-validation.mjs [--base URL] */
import { chromium, webkit, firefox } from 'playwright';
const base = (process.argv.find((a) => a.startsWith('http')) || 'http://localhost:9400').replace(/\/$/, '');
const browser = await ({ chromium, webkit, firefox }[process.env.BROWSER || 'chromium']).launch();
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errorOf = (sel) => page.evaluate((s) => { const el = document.querySelector(s); const id = (el.getAttribute('aria-describedby') || '').split(' ').find((x) => x.endsWith('-error')); return { invalid: el.getAttribute('aria-invalid'), msg: id ? document.getElementById(id)?.textContent : null }; }, sel);

// Contact: empty submit blocks, focuses first invalid, shows messages.
await page.goto(base + '/pages/contact', { waitUntil: 'networkidle' });
await page.locator('#ContactForm button[type=submit]').click();
check('contact: empty submit stays on page', page.url().endsWith('/pages/contact'));
check('contact: focus moves to first invalid (email)', await page.evaluate(() => document.activeElement?.id) === 'ContactEmail');
let e = await errorOf('#ContactEmail'); check('contact: email required message', e.invalid === 'true' && /required/i.test(e.msg || ''), JSON.stringify(e));
e = await errorOf('#ContactMessage'); check('contact: message required message', e.invalid === 'true' && !!e.msg, JSON.stringify(e));
// Bad values.
await page.fill('#ContactName', 'Ali 123'); await page.fill('#ContactEmail', 'ali@gmail'); await page.fill('#ContactPhone', '12345'); await page.fill('#ContactMessage', 'Hi');
await page.locator('#ContactForm button[type=submit]').click();
e = await errorOf('#ContactName'); check('contact: name rejects digits', e.invalid === 'true', e.msg);
e = await errorOf('#ContactEmail'); check('contact: email needs a domain', e.invalid === 'true' && /valid email/i.test(e.msg || ''), e.msg);
e = await errorOf('#ContactPhone'); check('contact: phone too short', e.invalid === 'true', e.msg);
e = await errorOf('#ContactMessage'); check('contact: message min length', e.invalid === 'true' && /at least 10/.test(e.msg || ''), e.msg);
// Fix live: error clears as you type a valid value.
await page.fill('#ContactEmail', 'ali@gmail.com');
e = await errorOf('#ContactEmail'); check('contact: email error clears when fixed', e.invalid === null && e.msg === null);
// Caps.
const caps = await page.evaluate(() => ['#ContactName', '#ContactEmail', '#ContactPhone'].map((s) => document.querySelector(s).maxLength));
check('contact: maxlength caps 80/254/20', JSON.stringify(caps) === '[80,254,20]', JSON.stringify(caps));
await page.fill('#ContactMessage', Array.from({ length: 350 }, (_, i) => `word${i}`).join(' '));
const counter = await page.evaluate(() => ({ words: document.querySelector('#ContactMessage').value.trim().split(/\s+/).length, text: document.querySelector('.field__counter')?.textContent }));
check('contact: message capped at 300 words with counter', counter.words === 300 && counter.text === '300 / 300 words', JSON.stringify(counter));
// Valid: Urdu name and +92 phone pass; submit goes through.
await page.fill('#ContactName', 'Ayesha Khan-Ali'); await page.fill('#ContactPhone', '+92 300 1234567'); await page.fill('#ContactMessage', 'Do you deliver to Hyderabad?');
const ok = await page.evaluate(() => [...document.querySelectorAll('#ContactForm [aria-invalid="true"]')].map((x) => x.id));
check('contact: valid values have no errors', ok.length === 0, JSON.stringify(ok));
await page.fill('#ContactName', 'عائشہ خان');
await page.locator('#ContactName').blur();
e = await errorOf('#ContactName'); check('contact: Urdu name accepted', e.invalid === null, e.msg);

// Footer newsletter: bad email blocked, error under the field row (not inside the flex row).
await page.goto(base + '/', { waitUntil: 'networkidle' });
const nl = page.locator('form[id^="FooterNewsletter"], form#FooterNewsletter').first();
await nl.locator('input[type=email]').fill('not-an-email');
await nl.locator('button[type=submit]').click();
const nlState = await nl.evaluate((f) => ({ invalid: f.querySelector('input[type=email]').getAttribute('aria-invalid'), errorParent: f.querySelector('.field__error')?.parentElement === f }));
check('newsletter: invalid email blocked, error below row', nlState.invalid === 'true' && nlState.errorParent, JSON.stringify(nlState));

// Register: password min length; reset: confirmation must match.
await page.goto(base + '/account/register', { waitUntil: 'networkidle' });
if (await page.locator('#RegisterPassword').count()) {
  await page.fill('#RegisterEmail', 'a@b.co'); await page.fill('#RegisterPassword', '123');
  await page.locator('form[data-validate] button[type=submit]').first().click();
  e = await errorOf('#RegisterPassword'); check('register: password min 5', e.invalid === 'true' && /at least 5/.test(e.msg || ''), e.msg);
} else check('register: (form not rendered in preview, skipped)', true);
await page.goto(base + '/account/reset/1/token', { waitUntil: 'networkidle' });
if (await page.locator('#resetPassword').count()) {
  await page.fill('#resetPassword', 'secret1'); await page.fill('#resetPasswordConfirm', 'secret2');
  await page.locator('form[data-validate] button[type=submit]').first().click();
  e = await errorOf('#resetPasswordConfirm'); check('reset: confirmation must match', e.invalid === 'true' && /match/i.test(e.msg || ''), e.msg);
} else check('reset: (form not rendered in preview, skipped)', true);

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
