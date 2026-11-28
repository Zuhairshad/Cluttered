/* Quick view: claims `quick-view:open` from product cards, loads `${url}?view=quick-view` (C4's <product-info>). Owner: C3. */
(() => {
  if (window.QuickViewController) return; // not window.QuickView: the modal's id="QuickView" shadows it
  const Theme = window.Theme || {};
  const modal = () => document.querySelector('[data-quick-view]');
  let trigger = null;
  let controller;

  const ensureProductAssets = (el) => {
    if (!document.querySelector(`link[href="${el.dataset.productCss}"]`)) {
      const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: el.dataset.productCss });
      document.head.append(link);
    }
    if (!customElements.get('product-info') && !document.querySelector(`script[src="${el.dataset.productJs}"]`)) {
      document.head.append(Object.assign(document.createElement('script'), { src: el.dataset.productJs, defer: true }));
    }
  };

  const open = async (url, from) => {
    const el = modal();
    if (!el) return false;
    document.dispatchEvent(new CustomEvent('overlay:open', { detail: { id: 'quick-view' } }));
    trigger = from;
    const content = el.querySelector('[data-quick-view-content]');
    content.replaceChildren();
    el.classList.add('is-loading');
    el.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
    Theme.lockScroll?.();
    Theme.trapFocus?.(el, el.querySelector('.quick-view__panel'));
    ensureProductAssets(el);

    controller?.abort();
    controller = new AbortController();
    try {
      const target = new URL(url, location.origin);
      target.searchParams.set('view', 'quick-view');
      const res = await fetch(target, { signal: controller.signal });
      if (!res.ok) throw new Error(String(res.status));
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const info = doc.querySelector('product-info');
      if (!info) throw new Error('no product-info');
      content.append(document.adoptNode(info));
      window.ProductInfo?.init?.(info);
      el.classList.remove('is-loading');
      document.dispatchEvent(new CustomEvent('quick-view:loaded', { detail: { root: info } }));
      Theme.trapFocus?.(el, el.querySelector('.quick-view__close'));
    } catch (e) {
      if (e.name === 'AbortError') return true;
      window.location.href = url; // fall back to the product page
    }
    return true;
  };

  const close = () => {
    const el = modal();
    if (!el || el.hidden) return;
    controller?.abort();
    el.classList.remove('is-open', 'is-loading');
    Theme.unlockScroll?.();
    Theme.releaseFocus?.(trigger);
    const panel = el.querySelector('.quick-view__panel');
    const done = () => { el.hidden = true; el.querySelector('[data-quick-view-content]').replaceChildren(); };
    if (Theme.prefersReducedMotion?.()) done();
    else panel.addEventListener('transitionend', done, { once: true });
    trigger = null;
  };

  document.addEventListener('quick-view:open', (e) => {
    if (!modal()) return; // unclaimed: the card falls back to the product page
    e.preventDefault();
    open(e.detail.url, e.detail.trigger);
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-quick-view-close]')) close(); });
  document.addEventListener('theme:escape', close);
  document.addEventListener('cart:open', close);
  document.addEventListener('overlay:open', (e) => { if (e.detail?.id !== 'quick-view') close(); });

  window.QuickViewController = { open, close };
})();
