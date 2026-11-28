// Interaction states for the shell (C2). Each state works on the reference and on our theme.
export default [
  {
    name: 'mega', only: ['1440'], settle: 900, selector: null,
    run: async (page) => { await page.locator('.site-nav__item--has-dropdown > a, .site-nav__link--has-dropdown, .header__menu-item--mega > a').first().hover(); },
    reset: async (page) => { await page.mouse.move(5, 800); await page.waitForTimeout(500); },
  },
  {
    name: 'drawer', only: ['390', '768'], settle: 900, selector: null,
    run: async (page) => { await page.locator('.js-drawer-open-nav, .header__icon--menu').first().click(); },
    reset: async (page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(600); },
  },
];
