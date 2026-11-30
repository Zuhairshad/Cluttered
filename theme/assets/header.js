/* Header: mega menu state, search bar, menu drawer, drawer accordions. Owner: C2.
   Uses Theme.trapFocus / releaseFocus / lockScroll / unlockScroll and the overlay:open + theme:escape contracts. */
(() => {
  if (window.__headerInit) return;
  window.__headerInit = true;

  const reducedMotion = () => window.Theme?.prefersReducedMotion?.() ?? false;
  const announce = (id) => document.dispatchEvent(new CustomEvent('overlay:open', { detail: { id } }));

  /* ---- Mega menu: CSS opens on :hover / :focus-within; JS mirrors aria-expanded, closes on Escape and makes
     click/tap on the trigger toggle instead of navigating (the reference trigger never navigates). ---- */
  const initMega = (root) => {
    const items = [...root.querySelectorAll('[data-mega]')];
    items.forEach((item) => {
      const trigger = item.querySelector('.header__menu-link');
      let suppressFocusOpen = false;
      let pointerType = 'mouse';
      let openAtPointerDown = false;
      const isOpen = () => item.classList.contains('is-open') && !item.classList.contains('is-closed');
      const set = (open) => {
        trigger.setAttribute('aria-expanded', String(open));
        item.classList.toggle('is-open', open);
        item.classList.toggle('is-closed', !open);
        if (open) items.forEach((other) => { if (other !== item && other.classList.contains('is-open')) other.dispatchEvent(new CustomEvent('mega:close')); });
      };
      item.addEventListener('mega:close', () => set(false));
      item.addEventListener('mouseenter', () => { if (pointerType === 'mouse') set(true); });
      item.addEventListener('mouseleave', () => {
        if (pointerType !== 'mouse') return;
        set(false);
        item.classList.remove('is-closed');
      });
      item.addEventListener('focusin', () => {
        if (suppressFocusOpen) { suppressFocusOpen = false; return; }
        if (pointerType === 'mouse') set(true);
      });
      item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) set(false); });
      trigger.addEventListener('pointerdown', (e) => { pointerType = e.pointerType || 'mouse'; openAtPointerDown = isOpen(); });
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        if (pointerType === 'mouse' && e.detail !== 0) { set(true); return; }
        /* Touch / pen tap, or keyboard Enter (detail 0): toggle. */
        set(e.detail === 0 ? !isOpen() : !openAtPointerDown);
        pointerType = 'mouse';
      });
      item.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !isOpen()) return;
        e.stopPropagation();
        set(false);
        suppressFocusOpen = true;
        trigger.focus();
      });
    });
    /* Escape anywhere closes an open menu. Safari doesn't focus links on click, so the item-level keydown above never fires there. */
    document.addEventListener('theme:escape', () => {
      items.forEach((item) => {
        if (!item.classList.contains('is-open')) return;
        const hadFocus = item.contains(document.activeElement);
        item.dispatchEvent(new CustomEvent('mega:close'));
        if (hadFocus) item.querySelector('.header__menu-link')?.focus({ preventScroll: true });
      });
    });
    /* A tap or click outside closes any open menu. */
    document.addEventListener('click', (e) => {
      items.forEach((item) => { if (!item.contains(e.target) && item.classList.contains('is-open')) item.dispatchEvent(new CustomEvent('mega:close')); });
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
