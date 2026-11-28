/* Interaction states for PDP + drawer captures (C4). Works on the reference markup and on our theme. */
// The reference is anything that isn't our local preview (no site name in the repo).
const isRef = (page) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(page.url());
const sel = (page, ref, local) => (isRef(page) ? ref : local);

export default [
  {
    name: 'accordion-open',
    run: async (page) => {
      const t = page.locator(sel(page, '.product-block--tab .collapsible-trigger-btn', '[data-accordion-trigger]')).first();
      await t.scrollIntoViewIfNeeded();
      await t.click();
    },
    selector: undefined,
    settle: 900,
    reset: async (page) => { await page.locator(sel(page, '.product-block--tab .collapsible-trigger-btn', '[data-accordion-trigger]')).first().click(); await page.waitForTimeout(500); },
  },
  {
    name: 'zoom-open',
    run: async (page) => {
      await page.evaluate(() => scrollTo(0, 0));
      const z = page.locator(sel(page, '.is-selected .product__photo-zoom', '[data-slide].is-active [data-zoom-open]')).first();
      await z.click();
    },
    settle: 900,
    reset: async (page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(600); },
  },
  {
    name: 'drawer-open',
    run: async (page) => {
      await page.evaluate(() => scrollTo(0, 0));
      await page.locator(sel(page, '.product-single__form .add-to-cart', '[data-add-button]')).first().click();
      await page.waitForTimeout(2500);
    },
    settle: 800,
    reset: async (page) => {
      // empty the cart again (never goes past the cart)
      await page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }); });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
    },
  },
];
