/* Product card behaviour. Owner: C3.
   - Mobile image slider: hydrate deferred slides on first interaction, keep dots in sync.
   - Quick add: single-variant products POST /cart/add.js; others open quick view.
   - Quick view: dispatches a cancelable `quick-view:open` ({ url, trigger }); quick-view.js claims it
     with preventDefault(). Unclaimed, it falls back to the product page. */
(() => {
  if (window.ProductCard) return;
  window.ProductCard = true;

  const hydrate = (slider) => {
    if (slider.dataset.hydrated) return;
    slider.dataset.hydrated = '1';
    slider.querySelectorAll('template[data-card-deferred]').forEach((t) => t.replaceWith(t.content.cloneNode(true)));
  };

  const syncDots = (slider) => {
    const dots = slider.parentElement.querySelectorAll('.card__dot');
    if (!dots.length) return;
    const i = Math.round(slider.scrollLeft / slider.clientWidth);
    dots.forEach((d, n) => d.classList.toggle('is-active', n === i));
  };

  ['touchstart', 'pointerdown', 'focusin'].forEach((type) =>
    document.addEventListener(type, (e) => {
      const slider = e.target.closest?.('[data-card-slider]');
      if (slider) hydrate(slider);
    }, { passive: true, capture: true })
  );
  document.addEventListener('scroll', (e) => {
    const slider = e.target.closest?.('[data-card-slider]');
    if (!slider) return;
    hydrate(slider);
    syncDots(slider);
  }, { passive: true, capture: true });

  // Hydrate visible sliders when idle so the second slide is ready before the first swipe.
  const touchLayout = window.matchMedia('(max-width: 768px), (pointer: coarse)');
  if (touchLayout.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      (window.requestIdleCallback || setTimeout)(() => hydrate(entry.target));
    }), { rootMargin: '200px 0px' });
    const observe = (root) => root.querySelectorAll('[data-card-slider]:not([data-hydrated])').forEach((s) => io.observe(s));
    observe(document);
    new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && observe(n))))
      .observe(document.body, { childList: true, subtree: true });
  }

  const openQuickView = (url, trigger) => {
    const ev = new CustomEvent('quick-view:open', { cancelable: true, detail: { url, trigger } });
    if (document.dispatchEvent(ev)) window.location.href = url; // nobody claimed it
  };

  const flash = (btn, cls) => {
    btn.classList.remove('is-loading');
    btn.classList.add(cls);
    setTimeout(() => btn.classList.remove(cls), 1600);
  };

  const quickAdd = async (btn) => {
    btn.classList.add('is-loading');
    const root = window.Shopify?.routes?.root || '/';
    try {
      const res = await fetch(`${root}cart/add.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items: [{ id: Number(btn.dataset.variantId), quantity: 1 }], sections: 'cart-drawer,header', sections_url: window.location.pathname }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.description || data.message);
      const cart = await fetch(`${root}cart.js`).then((r) => r.json());
      flash(btn, 'is-added');
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart, source: 'product-card', sections: data.sections } }));
      if (window.Theme?.settings?.cartType === 'page') window.location.href = `${root}cart`;
      else document.dispatchEvent(new CustomEvent('cart:open'));
    } catch (err) {
      btn.classList.remove('is-loading');
      window.location.href = btn.dataset.productUrl; // let the PDP explain (sold out, limits)
    }
  };

  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-card-quick-add]');
    if (add) {
      e.preventDefault();
      if (add.classList.contains('is-loading')) return;
      if (add.dataset.variantId) quickAdd(add);
      else openQuickView(add.dataset.productUrl, add);
      return;
    }
    const view = e.target.closest('[data-quick-view-trigger]');
    if (view) {
      e.preventDefault();
      openQuickView(view.dataset.productUrl, view);
    }
  });
})();
