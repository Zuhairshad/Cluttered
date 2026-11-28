/* Header: mega menu state, search bar, menu drawer, drawer accordions. Owner: C2.
   Uses Theme.trapFocus / releaseFocus / lockScroll / unlockScroll and the overlay:open + theme:escape contracts. */
(() => {
  if (window.__headerInit) return;
  window.__headerInit = true;

  const reducedMotion = () => window.Theme?.prefersReducedMotion?.() ?? false;
  const announce = (id) => document.dispatchEvent(new CustomEvent('overlay:open', { detail: { id } }));

  /* ---- Mega menu: CSS opens on :hover / :focus-within; JS mirrors aria-expanded and closes on Escape ---- */
  const initMega = (root) => {
    root.querySelectorAll('[data-mega]').forEach((item) => {
      const trigger = item.querySelector('.header__menu-link');
      const set = (open) => {
        trigger.setAttribute('aria-expanded', String(open));
        item.classList.toggle('is-open', open);
        if (open) item.classList.remove('is-closed');
      };
      item.addEventListener('mouseenter', () => set(true));
      item.addEventListener('mouseleave', () => { set(false); item.classList.remove('is-closed'); });
      item.addEventListener('focusin', () => set(true));
      item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) set(false); });
      item.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        set(false);
        item.classList.add('is-closed');
        trigger.focus();
      });
    });
  };

  /* ---- Search bar: replaces the header row ---- */
  const initSearch = (header) => {
    const panel = header.querySelector('[data-header-search]');
    if (!panel) return;
    const input = panel.querySelector('input[type="search"]');
    const openers = header.querySelectorAll('[data-search-open]');
    let lastTrigger = null;
    const open = (trigger) => {
      announce('header-search');
      lastTrigger = trigger;
      panel.hidden = false;
      openers.forEach((b) => b.setAttribute('aria-expanded', 'true'));
      input.focus();
    };
    const close = () => {
      if (panel.hidden) return;
      panel.hidden = true;
      openers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
    };
    openers.forEach((b) => b.addEventListener('click', () => open(b)));
    panel.querySelector('[data-search-close]')?.addEventListener('click', close);
    document.addEventListener('theme:escape', close);
    document.addEventListener('overlay:open', (e) => { if (e.detail?.id !== 'header-search') close(); });
    document.addEventListener('click', (e) => {
      if (!panel.hidden && !panel.contains(e.target) && !e.target.closest('[data-search-open]')) close();
    });
  };

  /* ---- Menu drawer ---- */
  const initDrawer = () => {
    const drawer = document.querySelector('[data-menu-drawer]');
    if (!drawer) return;
    const panel = drawer.querySelector('.menu-drawer__panel');
    const openers = document.querySelectorAll('[data-drawer-open="MenuDrawer"]');
    let trigger = null;
    let closing = null;

    const open = (btn) => {
      announce('menu-drawer');
      clearTimeout(closing);
      trigger = btn;
      drawer.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('is-open')));
      openers.forEach((b) => b.setAttribute('aria-expanded', 'true'));
      window.Theme?.lockScroll?.();
      window.Theme?.trapFocus?.(panel, drawer.querySelector('.menu-drawer__close'));
    };
    const close = () => {
      if (drawer.hidden || !drawer.classList.contains('is-open')) return;
      drawer.classList.remove('is-open');
      openers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
      window.Theme?.unlockScroll?.();
      window.Theme?.releaseFocus?.(trigger);
      closing = setTimeout(() => { drawer.hidden = true; }, reducedMotion() ? 0 : 450);
    };

    openers.forEach((b) => b.addEventListener('click', () => open(b)));
    drawer.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', close));
    document.addEventListener('theme:escape', close);
    document.addEventListener('overlay:open', (e) => { if (e.detail?.id !== 'menu-drawer') close(); });
    window.matchMedia('(min-width: 769px)').addEventListener('change', (mq) => { if (mq.matches) close(); });

    drawer.querySelectorAll('[data-collapsible-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.getAttribute('aria-controls'));
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        if (target) target.hidden = expanded;
      });
    });
  };

  const init = () => {
    document.querySelectorAll('[data-header]').forEach((header) => { initMega(header); initSearch(header); });
    initDrawer();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* Theme editor: re-run when the header section reloads. */
  document.addEventListener('shopify:section:load', (e) => {
    if (!e.target.querySelector('[data-header]')) return;
    window.__headerInit = true;
    e.target.querySelectorAll('[data-header]').forEach((header) => { initMega(header); initSearch(header); });
    initDrawer();
  });
})();
