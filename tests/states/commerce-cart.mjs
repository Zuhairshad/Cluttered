/* Cart-page states (C4): recently viewed history, as on the reference capture (one product viewed). */
export default [
  {
    name: 'with-history',
    run: async (page) => {
      const isRef = page.url().includes('reference.example');
      await page.evaluate((h) => { try { localStorage.setItem('recently-viewed-products', JSON.stringify([h])); } catch {} }, isRef ? 'harper-ring' : 'lune-studs');
      if (!isRef) { await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200); }
    },
    settle: 800,
  },
];
