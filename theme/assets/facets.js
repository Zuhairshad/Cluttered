/* Collection/search results: sort, filters (sidebar + drawer), re-rendered through the Section Rendering API. Owner: C3. */
(() => {
  if (window.Facets) return;
  const Theme = window.Theme || {};
  const PARTS = ['[data-collection-results]', '[data-facets]', '[data-results-count]'];

  let controller;
  const render = async (section, href) => {
    // Filter links rendered from a section response can carry section_id; never leak it into the page URL.
    const clean = new URL(href, location.origin);
    clean.searchParams.delete('section_id');
    const url = clean.pathname + clean.search;
    const results = section.querySelector('[data-collection-results]');
    results?.classList.add('is-loading');
    controller?.abort();
    controller = new AbortController();
    const focusedId = document.activeElement?.id;
    try {
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}section_id=${section.dataset.sectionId}`, { signal: controller.signal });
      if (!res.ok) throw new Error(String(res.status));
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      for (const sel of PARTS) {
        const fresh = doc.querySelectorAll(sel);
        section.querySelectorAll(sel).forEach((el, i) => fresh[i] && el.replaceWith(fresh[i]));
      }
      if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
      history.replaceState(history.state, '', url);
      document.dispatchEvent(new CustomEvent('collection:reloaded', { detail: { sectionId: section.dataset.sectionId } }));
    } catch (e) {
      if (e.name !== 'AbortError') window.location.href = url;
    }
  };

  const urlFor = (section, form) => {
    const params = new URLSearchParams(form ? new FormData(form) : undefined);
    const q = new URLSearchParams(location.search).get('q');
    if (q && !params.has('q')) params.set('q', q);
    const sort = section.querySelector('[data-collection-sort]');
    if (sort) params.set('sort_by', sort.value);
    for (const [k, v] of [...params]) if (v === '') params.delete(k);
    return `${location.pathname}?${params}`;
  };

  const debouncedRender = (Theme.debounce || ((fn) => fn))((section, form) => render(section, urlFor(section, form)), 600);

  document.addEventListener('change', (e) => {
    const section = e.target.closest('[data-section-id]');
    if (!section) return;
    if (e.target.matches('[data-collection-sort]')) {
      render(section, urlFor(section, section.querySelector('[data-facets-form]')));
      return;
    }
    const form = e.target.closest('[data-facets-form]');
    if (!form) return;
    if (e.target.matches('[data-facets-price]')) debouncedRender(section, form);
    else render(section, urlFor(section, form));
  });
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-facets-form]');
    if (!form) return;
    e.preventDefault();
    const section = form.closest('[data-section-id]');
    render(section, urlFor(section, form));
  });

  /* Collapsible groups: height animates via grid-template-rows in CSS. */
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-facets-toggle]');
    if (toggle) {
      const group = toggle.closest('[data-facets-group]');
      const open = !group.classList.contains('is-open');
      group.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      return;
    }
    const remove = e.target.closest('[data-facet-remove]');
    if (remove) {
      const section = remove.closest('[data-section-id]');
      if (!section) return;
      e.preventDefault();
      render(section, remove.getAttribute('href'));
      return;
    }
    const opener = e.target.closest('[data-facets-open]');
    if (opener) openDrawer(document.getElementById(opener.getAttribute('aria-controls')), opener);
    if (e.target.closest('[data-facets-close]')) closeDrawer(e.target.closest('[data-facets-drawer]'));
  });

  /* Drawer */
  let current = null;
  let trigger = null;
  const openDrawer = (drawer, from) => {
    if (!drawer) return;
    document.dispatchEvent(new CustomEvent('overlay:open', { detail: { id: drawer.id } }));
    current = drawer;
    trigger = from;
    drawer.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('is-open')));
    from?.setAttribute('aria-expanded', 'true');
    Theme.lockScroll?.();
    Theme.trapFocus?.(drawer, drawer.querySelector('.facets-drawer__close'));
  };
  const closeDrawer = (drawer = current) => {
    if (!drawer || drawer.hidden) return;
    drawer.classList.remove('is-open');
    trigger?.setAttribute('aria-expanded', 'false');
    Theme.unlockScroll?.();
    Theme.releaseFocus?.(trigger);
    const done = () => { drawer.hidden = true; };
    if (Theme.prefersReducedMotion?.()) done();
    else drawer.querySelector('.facets-drawer__panel').addEventListener('transitionend', done, { once: true });
    current = null;
  };
  document.addEventListener('theme:escape', () => closeDrawer());
  document.addEventListener('overlay:open', (e) => { if (current && e.detail?.id !== current.id) closeDrawer(); });

  window.Facets = { render, openDrawer, closeDrawer };
})();
