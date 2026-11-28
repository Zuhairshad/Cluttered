/* Cart-page states (C4): recently viewed history, as on the reference capture (one product viewed). */
export default [
  {
    name: 'with-history',
    run: async (page) => {
      // reference = anything but the local preview; its product handle comes from REF_PRODUCT_HANDLE (not stored in the repo)
      const isRef = !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(page.url());
      const handle = isRef ? process.env.REF_PRODUCT_HANDLE : 'lune-studs';
      if (!handle) return;
      await page.evaluate((h) => { try { localStorage.setItem('recently-viewed-products', JSON.stringify([h])); } catch {} }, handle);
      if (!isRef) { await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200); }
    },
    settle: 800,
  },
];
