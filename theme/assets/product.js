/* Product page: <product-info>, <product-recommendations>, <recently-viewed>. Owner: C4.
   Contracts: coordination/COMPONENT_CONTRACTS.md (product-form, cart events, quick view).
   <product-info> boots in connectedCallback, so markup inserted later (C3's quick-view modal) initialises itself.
   Inside a modal ([data-quick-view], dialog) it never touches the URL, the sticky bar or recently viewed. */
(() => {
  if (customElements.get('product-info')) return;

  const EASE = (t) => 1 - Math.pow(1 - t, 4); // close to the reference's settle curve (cubic-bezier(.165,.84,.44,1))
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RECENT_KEY = 'recently-viewed-products';

  function animateScroll(el, to, duration = 600) {
    if (reduced() || duration === 0) { el.scrollLeft = to; return Promise.resolve(); }
    const from = el.scrollLeft;
    const start = performance.now();
    el.classList.add('is-animating');
    return new Promise((resolve) => {
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        el.scrollLeft = from + (to - from) * EASE(t);
        if (t < 1) requestAnimationFrame(step);
        else { el.classList.remove('is-animating'); resolve(); }
      };
      requestAnimationFrame(step);
    });
  }

  function formatMoney(cents, format = 'Rs.{{amount}}') {
    const value = (Number(cents) || 0) / 100;
    const group = (n, d, sep = ',', dec = '.') => {
      const [i, f] = n.toFixed(d).split('.');
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (f ? dec + f : '');
    };
    return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, key) => ({
      amount: group(value, 2), amount_no_decimals: group(value, 0),
      amount_with_comma_separator: group(value, 2, '.', ','), amount_no_decimals_with_comma_separator: group(value, 0, '.'),
    }[key] ?? group(value, 2)));
  }

  class ProductInfo extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return;
      this.dataset.ready = 'true';
      try { this.data = JSON.parse(this.querySelector('[data-product-json]')?.textContent || '{}'); } catch { this.data = { variants: [] }; }
      this.inModal = !!this.closest('[data-quick-view], dialog, .quick-view');
      this.form = this.querySelector('[data-product-form]');
      this.initGallery();
      this.initPicker();
      this.initForm();
      this.initAccordions();
      if (!this.inModal) { this.initSticky(); this.rememberViewed(); }
      this.dispatchEvent(new CustomEvent('product:ready', { bubbles: true, detail: { root: this } }));
    }

    disconnectedCallback() { this.stickyObserver?.disconnect(); }

    /* ------------------------------------------------------------ gallery */
    initGallery() {
      const g = (this.gallery = this.querySelector('[data-gallery]'));
      if (!g) return;
      this.viewport = g.querySelector('[data-viewport]');
      this.slides = [...g.querySelectorAll('[data-slide]')];
      this.thumbs = [...g.querySelectorAll('[data-thumb]')];
      this.dots = [...g.querySelectorAll('[data-dot]')];
      const start = Math.max(0, this.slides.findIndex((s) => s.classList.contains('is-active')));
      this.index = -1;
      this.setActive(start);
      if (start > 0) requestAnimationFrame(() => this.goTo(start, false));

      g.addEventListener('click', (e) => {
        const nav = e.target.closest('[data-thumb], [data-dot]');
        if (nav) { this.goTo(Number(nav.dataset.index)); return; }
        const zoom = e.target.closest('[data-zoom-open]');
        if (zoom) this.openZoom(Number(zoom.dataset.index));
      });

      let settle;
      const onSettle = () => {
        if (this.viewport.classList.contains('is-animating')) return;
        const w = this.viewport.clientWidth || 1;
        this.setActive(Math.round(this.viewport.scrollLeft / w));
      };
      this.viewport.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(onSettle, 90); }, { passive: true });
      this.viewport.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') this.goTo(this.index + 1);
        if (e.key === 'ArrowLeft') this.goTo(this.index - 1);
      });
      window.addEventListener('resize', () => this.goTo(this.index, false));

      this.zoom = g.querySelector('[data-zoom-dialog]');
      if (this.zoom) this.initZoom();
    }

    goTo(i, animate = true) {
      if (!this.slides?.length) return;
      const n = this.slides.length;
      const index = ((i % n) + n) % n; // wraps like the reference
      this.setActive(index);
      return animateScroll(this.viewport, index * this.viewport.clientWidth, animate ? 600 : 0);
    }

    setActive(index) {
      if (index === this.index && this.slides[index]?.classList.contains('is-active')) return;
      this.index = index;
      this.slides.forEach((s, i) => { s.classList.toggle('is-active', i === index); s.toggleAttribute('inert', i !== index); }); // off-screen slides out of the Tab order (swipe still works)
      for (const list of [this.thumbs, this.dots]) list.forEach((el, i) => {
        el.classList.toggle('is-active', i === index);
        if (i === index) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
      });
      const thumb = this.thumbs[index];
      const col = thumb?.parentElement;
      if (thumb && col && col.scrollHeight > col.clientHeight) col.scrollTo({ top: thumb.offsetTop - col.clientHeight / 2 + thumb.clientHeight / 2, behavior: reduced() ? 'auto' : 'smooth' });
    }

    goToMedia(mediaId) {
      if (!mediaId) return;
      const i = this.slides?.findIndex((s) => s.dataset.mediaId === String(mediaId));
      if (i >= 0 && i !== this.index) this.goTo(i);
    }

    /* --------------------------------------------------------------- zoom */
    initZoom() {
      const d = this.zoom;
      this.zoomTrack = d.querySelector('[data-zoom-track]');
      d.addEventListener('click', (e) => {
        if (e.target.closest('[data-zoom-close]')) this.closeZoom();
        else if (e.target.closest('[data-zoom-prev]')) this.zoomStep(-1);
        else if (e.target.closest('[data-zoom-next]')) this.zoomStep(1);
        else if (e.target === d || e.target.closest('.pdp-zoom__slide')) this.closeZoom();
      });
      d.addEventListener('cancel', (e) => { e.preventDefault(); this.closeZoom(); });
      d.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') this.zoomStep(1);
        if (e.key === 'ArrowLeft') this.zoomStep(-1);
      });
      document.addEventListener('overlay:open', (e) => { if (e.detail?.id !== 'product-zoom' && d.open) this.closeZoom(); });
    }

    openZoom(index) {
      const d = this.zoom;
      if (!d || d.open) return;
      d.querySelectorAll('img[data-src]').forEach((img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
      document.dispatchEvent(new CustomEvent('overlay:open', { detail: { id: 'product-zoom' } }));
      this.zoomTrigger = document.activeElement;
      d.showModal();
      window.Theme?.lockScroll?.();
      this.zoomTrack.scrollLeft = index * this.zoomTrack.clientWidth;
      requestAnimationFrame(() => d.classList.add('is-open'));
    }

    zoomStep(dir) {
      const t = this.zoomTrack;
      const n = t.children.length;
      const i = (Math.round(t.scrollLeft / t.clientWidth) + dir + n) % n;
      animateScroll(t, i * t.clientWidth, 350);
    }

    closeZoom() {
      const d = this.zoom;
      if (!d?.open || d.classList.contains('is-closing')) return;
      const i = Math.round(this.zoomTrack.scrollLeft / (this.zoomTrack.clientWidth || 1));
      d.classList.add('is-closing');
      d.classList.remove('is-open');
      setTimeout(() => {
        d.classList.remove('is-closing');
        d.close();
        window.Theme?.unlockScroll?.();
        this.goTo(i, false);
        // the gallery now shows the image closed on; its zoom button is the only non-inert one
        const back = this.zoomTrigger?.closest?.('[inert]') || !this.zoomTrigger?.isConnected ? this.slides[i]?.querySelector('[data-zoom-open]') : this.zoomTrigger;
        back?.focus?.({ preventScroll: true });
      }, reduced() ? 0 : 250);
    }

    /* ------------------------------------------------------------- picker */
    initPicker() {
      this.fieldsets = [...this.querySelectorAll('.variant-picker')];
      if (!this.fieldsets.length) return;
      this.addEventListener('change', (e) => {
        if (e.target.matches('[data-option-value]')) this.onOptionChange();
      });
    }

    selectedOptions() {
      return this.fieldsets.map((fs) => fs.querySelector('[data-option-value]:checked')?.value ?? null);
    }

    onOptionChange() {
      const selected = this.selectedOptions();
      const complete = selected.every((v) => v !== null);
      const variant = complete ? this.data.variants.find((v) => v.options.every((o, i) => o === selected[i])) : null;
      this.variant = variant || null;
      this.updatePickerAvailability(selected);
      this.updateForm(variant, complete ? null : this.data.options[selected.findIndex((v) => v === null)]);
      if (!variant) return;
      if (variant.media) this.goToMedia(variant.media);
      if (!this.inModal && this.dataset.updateUrl === 'true') {
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url);
      }
      this.renderPrice(variant);
      this.dispatchEvent(new CustomEvent('product:variant-change', { bubbles: true, detail: { variant, root: this } }));
    }

    updatePickerAvailability(selected) {
      this.fieldsets.forEach((fs, oi) => {
        fs.querySelectorAll('[data-option-value]').forEach((input) => {
          const ok = this.data.variants.some((v) => v.available && v.options[oi] === input.value
            && v.options.every((o, j) => j === oi || selected[j] === null || selected[j] === o));
          const label = fs.querySelector(`label[for="${input.id}"]`);
          label?.classList.toggle('is-unavailable', !ok);
        });
      });
    }

    async renderPrice(variant) {
      const target = this.querySelector('[data-pdp-price]');
      const section = this.dataset.section;
      if (!target || !section) return;
      this.priceRequest?.abort();
      const ctrl = (this.priceRequest = new AbortController());
      try {
        const view = this.dataset.view ? `&view=${encodeURIComponent(this.dataset.view)}` : '';
        const url = `${this.dataset.url}?variant=${variant.id}${view}&section_id=${encodeURIComponent(section)}`;
        const html = await (await fetch(url, { signal: ctrl.signal })).text();
        const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-pdp-price]');
        if (fresh) target.innerHTML = fresh.innerHTML;
      } catch (err) {
        if (err.name !== 'AbortError') console.warn('[product] price refresh failed', err);
      }
      this.syncSticky();
    }

    /* --------------------------------------------------------------- form */
    initForm() {
      const wrap = this.form;
      if (!wrap) return;
      this.formEl = wrap.querySelector('form');
      this.addButton = wrap.querySelector('[data-add-button]');
      this.formEl?.addEventListener('submit', (e) => this.onSubmit(e));
    }

    updateForm(variant, missingOption) {
      const wrap = this.form;
      if (!wrap) return;
      const idInput = wrap.querySelector('[data-variant-id]');
      const label = wrap.querySelector('[data-add-label]');
      const buyNow = wrap.querySelector('[data-buy-now]');
      let text = wrap.dataset.labelAdd;
      let disabled = false;
      if (!variant) {
        disabled = true;
        text = missingOption ? wrap.dataset.labelChoose.replace('__OPTION__', missingOption.toLowerCase()) : wrap.dataset.labelSoldOut;
      } else if (!variant.available) {
        disabled = true;
        text = wrap.dataset.labelSoldOut;
      }
      idInput.value = variant ? variant.id : '';
      idInput.disabled = !variant;
      this.addButton.disabled = disabled;
      label.textContent = text;
      buyNow?.classList.toggle('is-hidden', disabled);
      this.setError('');
      this.syncSticky();
    }

    setError(message) {
      const box = this.form?.querySelector('[data-form-error]');
      if (!box) return;
      box.textContent = message;
      box.hidden = !message;
    }

    async onSubmit(e) {
      e.preventDefault();
      const btn = this.addButton;
      const idInput = this.form.querySelector('[data-variant-id]');
      if (!btn || btn.disabled || btn.classList.contains('is-loading') || !idInput?.value) return;
      btn.classList.add('is-loading');
      btn.setAttribute('aria-busy', 'true');
      this.setError('');
      const drawer = document.querySelector('cart-drawer');
      const sections = drawer?.dataset.sectionId ? [drawer.dataset.sectionId] : [];
      try {
        const res = await fetch(`${window.Shopify?.routes?.root || '/'}cart/add.js`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items: [{ id: Number(idInput.value), quantity: 1 }], sections: sections.join(','), sections_url: window.location.pathname }),
        });
        const added = await res.json();
        if (!res.ok || added.status) throw new Error(added.description || added.message || this.form.dataset.labelError);
        const cart = await (await fetch(`${window.Shopify?.routes?.root || '/'}cart.js`)).json();
        document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart, source: 'product-form', sections: added.sections || null } }));
        document.dispatchEvent(new CustomEvent('cart:open', { detail: { source: 'product-form' } }));
        const status = this.form.querySelector('[data-form-status]');
        if (status) status.textContent = this.form.dataset.labelAdded;
      } catch (err) {
        this.setError(err.message || this.form.dataset.labelError);
        this.form.dispatchEvent(new CustomEvent('cart:error', { bubbles: true, detail: { message: err.message } }));
      } finally {
        btn.classList.remove('is-loading');
        btn.removeAttribute('aria-busy');
      }
    }

    /* --------------------------------------------------------- accordions */
    initAccordions() {
      this.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-accordion-trigger]');
        if (!trigger || !this.contains(trigger)) return;
        const panel = trigger.parentElement.querySelector('[data-accordion-panel]');
        if (panel) this.toggleAccordion(trigger, panel);
      });
    }

    toggleAccordion(trigger, panel) {
      const open = trigger.getAttribute('aria-expanded') !== 'true';
      trigger.setAttribute('aria-expanded', String(open));
      trigger.parentElement.classList.toggle('is-open', open);
      const done = () => { panel.style.height = ''; if (!open) panel.hidden = true; };
      if (reduced()) { panel.hidden = !open; return; }
      if (open) {
        panel.hidden = false;
        panel.style.height = '0px';
        requestAnimationFrame(() => { panel.style.height = `${panel.scrollHeight}px`; });
      } else {
        panel.style.height = `${panel.scrollHeight}px`;
        requestAnimationFrame(() => { panel.style.height = '0px'; });
      }
      clearTimeout(panel._t);
      panel._t = setTimeout(done, 320);
    }

    /* ------------------------------------------------- mobile sticky ATC */
    initSticky() {
      this.sticky = this.querySelector('[data-sticky-atc]');
      if (!this.sticky || !this.addButton) return;
      const mq = window.matchMedia('(max-width: 767px)');
      let inView = true;
      const render = () => {
        const show = !inView && mq.matches && !document.body.classList.contains('overflow-hidden');
        this.sticky.classList.toggle('is-visible', show);
        this.sticky.setAttribute('aria-hidden', String(!show));
        this.sticky.querySelector('[data-sticky-button]').tabIndex = show ? 0 : -1;
        document.body.classList.toggle('has-sticky-atc', show);
      };
      this.stickyObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; render(); /* reference: any time the button is off screen */ });
      this.stickyObserver.observe(this.addButton);
      new MutationObserver(render).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      mq.addEventListener('change', render);
      this.sticky.querySelector('[data-sticky-button]').addEventListener('click', () => this.addButton.click());
      this.syncSticky();
    }

    syncSticky() {
      if (!this.sticky || !this.addButton) return;
      const btn = this.sticky.querySelector('[data-sticky-button]');
      btn.disabled = this.addButton.disabled;
      this.sticky.querySelector('[data-sticky-text]').textContent = this.form.querySelector('[data-add-label]').textContent.trim();
      const price = this.querySelector('[data-pdp-price] .price__sale, [data-pdp-price] .price__regular');
      if (price) this.sticky.querySelector('[data-sticky-price]').textContent = price.textContent.trim();
    }

    /* ------------------------------------------------------ recently viewed */
    rememberViewed() {
      const handle = this.dataset.productHandle;
      if (!handle) return;
      try {
        const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter((h) => h !== handle);
        list.unshift(handle);
        localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12)));
      } catch { /* storage unavailable: recently viewed simply stays hidden */ }
    }
  }
  customElements.define('product-info', ProductInfo);
  window.ProductInfo = { init: (root) => root?.querySelectorAll?.('product-info').forEach((el) => el.connectedCallback()) };

  /* Product Recommendations API: the section ships empty; fetch its rendered markup when near the viewport. */
  class ProductRecommendations extends HTMLElement {
    connectedCallback() {
      if (this.dataset.loaded || this.children.length) return;
      const load = async () => {
        this.dataset.loaded = 'true';
        try {
          const html = await (await fetch(this.dataset.url)).text();
          const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector('product-recommendations');
          if (fresh && fresh.innerHTML.trim()) this.innerHTML = fresh.innerHTML;
          else this.remove();
        } catch { this.remove(); }
      };
      new IntersectionObserver((entries, obs) => { if (entries.some((e) => e.isIntersecting)) { obs.disconnect(); load(); } }, { rootMargin: '0px 0px 400px 0px' }).observe(this);
    }
  }
  if (!customElements.get('product-recommendations')) customElements.define('product-recommendations', ProductRecommendations);

  /* Recently viewed: handles from localStorage → /products/<handle>.js → light cards using C3's card classes. Hidden until there is
     history (reference: theme.RecentlyViewed adds .hide when the list is empty). */
  class RecentlyViewed extends HTMLElement {
    async connectedCallback() {
      if (this.dataset.loaded) return;
      this.dataset.loaded = 'true';
      let handles = [];
      try { handles = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return; }
      handles = handles.filter((h) => h && h !== this.dataset.current).slice(0, Number(this.dataset.limit) || 4);
      if (!handles.length) return;
      const root = window.Shopify?.routes?.root || '/';
      const products = (await Promise.all(handles.map((h) => fetch(`${root}products/${h}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null)))).filter(Boolean);
      if (!products.length) return;
      const list = this.querySelector('[data-recent-list]');
      list.replaceChildren(...products.map((p) => this.card(p)));
      this.hidden = false;
    }

    card(p) {
      const li = document.createElement('li');
      li.className = 'pdp-recs__item';
      const price = formatMoney(p.price, this.dataset.moneyFormat);
      const img = p.featured_image ? `${p.featured_image}${p.featured_image.includes('?') ? '&' : '?'}width=540` : '';
      const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      li.innerHTML = `<div class="product-card product-card--recent${p.available ? '' : ' product-card--sold-out'}">
          <div class="card__media">${img ? `<img src="${esc(img)}" alt="" loading="lazy" width="540" height="810">` : ''}</div>
          <div class="card__info">
            <a class="card__link card__title" href="${esc(p.url)}">${esc(p.title)}</a>
            <div class="price"><span class="price__regular">${p.price_varies ? esc(this.dataset.from.replace('__PRICE__', price)) : esc(price)}</span></div>
          </div>
        </div>`;
      return li;
    }
  }
  if (!customElements.get('recently-viewed')) customElements.define('recently-viewed', RecentlyViewed);
})();
