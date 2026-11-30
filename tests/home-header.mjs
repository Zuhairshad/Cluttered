#!/usr/bin/env node
/** C2 header regressions (C4R1–C4R4). Usage: node tests/home-header.mjs [--base http://localhost:9401] */
import { chromium, webkit, firefox } from 'playwright';
const base = (process.argv.find((a) => a.startsWith('http')) || process.env.THEME_URL || 'http://localhost:9401').replace(/\/$/, '');
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const browser = await ({ chromium, webkit, firefox }[process.env.BROWSER || 'chromium']).launch();
const megaState = (p) => p.evaluate(() => { const t = document.querySelector('.header__menu-item--mega > a'); return { expanded: t.getAttribute('aria-expanded'), opacity: getComputedStyle(document.querySelector('.mega')).opacity, url: location.pathname }; });

// C4R1: keyboard Escape closes the mega menu and focus returns to the trigger.
{
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.locator('.header__menu-item--mega > a').focus();
  await p.waitForTimeout(100); // one rendered frame after focus, as with a real keypress
  // Safari/WebKit only tabs to links with Option held (macOS default), so use Alt+Tab there.
  await p.keyboard.press(process.env.BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab'); await p.waitForTimeout(100);
  const open = await megaState(p);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const closed = await megaState(p);
  const focusOnTrigger = await p.evaluate(() => document.activeElement === document.querySelector('.header__menu-item--mega > a'));
  check('C4R1 keyboard opens mega', open.expanded === 'true' && Number(open.opacity) > 0.9, JSON.stringify(open));
  check('C4R1 Escape closes mega and returns focus', closed.expanded === 'false' && Number(closed.opacity) < 0.1 && focusOnTrigger, JSON.stringify(closed));
  // Mouse click on the trigger does not navigate.
  await p.mouse.move(5, 600); await p.waitForTimeout(300);
  await p.locator('.header__menu-item--mega > a').click(); await p.waitForTimeout(400);
  const clicked = await megaState(p);
  check('C4R2 mouse click opens without navigating', clicked.url === '/' && clicked.expanded === 'true', JSON.stringify(clicked));
  await p.context().close();
}
// C4R2: tap on a 1024 touch device toggles the mega menu, never navigates.
{
  const p = await (await browser.newContext({ viewport: { width: 1024, height: 1366 }, hasTouch: true, isMobile: false, reducedMotion: 'reduce' })).newPage();
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.locator('.header__menu-item--mega > a').tap(); await p.waitForTimeout(400);
  const first = await megaState(p);
  await p.locator('.header__menu-item--mega > a').tap(); await p.waitForTimeout(400);
  const second = await megaState(p);
  check('C4R2 first tap opens', first.url === '/' && first.expanded === 'true' && Number(first.opacity) > 0.9, JSON.stringify(first));
  check('C4R2 second tap closes', second.url === '/' && second.expanded === 'false' && Number(second.opacity) < 0.1, JSON.stringify(second));
  await p.locator('.header__menu-item--mega > a').tap(); await p.waitForTimeout(300);
  await p.locator('.hero').tap(); await p.waitForTimeout(400);
  const outside = await megaState(p);
  check('C4R2 tap outside closes', outside.expanded === 'false' && Number(outside.opacity) < 0.1, JSON.stringify(outside));
  await p.context().close();
}
// C4R3: cart indicator is a 15px dot, no visible number, count stays in the accessible text and has no stale aria-label.
{
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.evaluate(() => { const el = document.querySelector('[data-cart-count]'); el.textContent = '2'; el.dataset.count = '2'; el.classList.remove('is-empty'); });
  const dot = await p.evaluate(() => { const el = document.querySelector('[data-cart-count]'); const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return { w: r.width, h: r.height, bg: s.backgroundColor, fs: s.fontSize, aria: el.getAttribute('aria-label'), text: el.textContent }; });
  check('C4R3 dot 15px #191919, digits hidden, no aria-label', dot.w === 15 && dot.h === 15 && dot.bg === 'rgb(25, 25, 25)' && dot.fs === '0px' && dot.aria === null && dot.text === '2', JSON.stringify(dot));
  await p.context().close();
}
// C4R4: only one announcement interval runs after repeated hover/focus cycles.
{
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.addInitScript(() => { const orig = window.setInterval; window.__intervals = new Set(); window.setInterval = (...a) => { const id = orig(...a); window.__intervals.add(id); return id; }; const clear = window.clearInterval; window.clearInterval = (id) => { window.__intervals.delete(id); return clear(id); }; });
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  const multi = await p.evaluate(() => document.querySelectorAll('.announcement__slide').length);
  if (multi > 1) {
    for (let i = 0; i < 3; i++) await p.evaluate(() => { const b = document.querySelector('.announcement'); b.dispatchEvent(new Event('mouseleave')); b.dispatchEvent(new FocusEvent('focusout')); });
    const running = await p.evaluate(() => window.__intervals.size);
    check('C4R4 single announcement timer', running === 1, `${running} intervals`);
  } else check('C4R4 single announcement timer (skipped: 1 slide)', true);
  await p.context().close();
}
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
