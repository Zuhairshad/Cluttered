/* Cart: <cart-items> (cart page + drawer base), <cart-drawer>, header count. Owner: C4.
   Contract (coordination/COMPONENT_CONTRACTS.md): every successful mutation dispatches `cart:updated` {cart, source, sections};
   `cart:open` / `cart:close` drive the drawer; [data-cart-count] elements get the item count; [data-cart-toggle] opens the drawer.
   Discount codes are never validated here: the field submits to /checkout?discount=CODE and Shopify applies it. */
(() => {
  if (customElements.get('cart-items')) return;
  const root = () => window.Shopify?.routes?.root || '/';
  const stripSections = (json) => { const { sections, ...cart } = json; return cart; };

  /* Header count: every [data-cart-count] gets the number and data-count (C2 styles the bubble from it). */
  document.addEventListener('cart:updated', (e) => {
    const count = e.detail?.cart?.item_count;
    if (typeof count !== 'number') return;
    document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = count; el.dataset.count = count; el.classList.toggle('is-empty', count === 0); });
  });

  class CartItems extends HTMLElement {
    get source() { return 'cart-page'; }

    connectedCallback() {
      if (this.dataset.ready) return;
      this.dataset.ready = 'true';
      this.sectionId = this.dataset.sectionId;
      this.addEventListener('click', (e) => this.onClick(e));
      this.addEventListener('change', (e) => { if (e.target.matches('[data-qty-input]')) this.onInput(e.target); });
      this.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-qty-input]')) { e.preventDefault(); this.onInput(e.target); } });
      this.onExternalUpdate = (e) => { if (e.detail?.source !== this.source) this.refresh(e.detail?.sections); };
      document.addEventListener('cart:updated', this.onExternalUpdate);
    }

    disconnectedCallback() { document.removeEventListener('cart:updated', this.onExternalUpdate); }

    onClick(e) {
      const minus = e.target.closest('[data-qty-minus]');
      const plus = e.target.closest('[data-qty-plus]');
      const remove = e.target.closest('[data-cart-remove]');
      if (!minus && !plus && !remove) return;
      const item = e.target.closest('[data-cart-item]');
      if (!item) return;
      e.preventDefault();
      const input = item.querySelector('[data-qty-input]');
      const current = Number(input.value) || 0;
      const next = remove ? 0 : Math.max(0, current + (plus ? 1 : -1));
      const max = Number(input.max) || Infinity;
      if (next > max) { this.showItemError(item, input.dataset.maxMessage || ''); return; }
      input.value = next;
      this.update(item, next);
    }

    onInput(input) {
      const item = input.closest('[data-cart-item]');
      clearTimeout(this.inputTimer);
      this.inputTimer = setTimeout(() => this.update(item, Math.max(0, Number(input.value) || 0)), 300);
    }

    async update(item, quantity) {
      const key = item.dataset.key;
      item.classList.add('is-updating');
      this.setError('');
      const focusedKey = document.activeElement?.closest?.('[data-cart-item]')?.dataset.key;
      const focusedSel = document.activeElement?.matches?.('[data-qty-plus]') ? '[data-qty-plus]' : document.activeElement?.matches?.('[data-qty-minus]') ? '[data-qty-minus]' : '[data-qty-input]';
      try {
        const res = await fetch(`${root()}cart/change.js`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ id: key, quantity, sections: this.sectionId, sections_url: window.location.pathname }),
        });
        const json = await res.json();
        if (!res.ok || json.status) throw new Error(json.description || json.message || this.dataset.errorMessage);
        this.render(json.sections);
        this.restoreFocus(focusedKey, focusedSel);
        this.announce();
        document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart: stripSections(json), source: this.source, sections: json.sections || null } }));
      } catch (err) {
        item.classList.remove('is-updating');
        this.showItemError(item, err.message || this.dataset.errorMessage);
        const fresh = await fetch(`${root()}cart.js`).then((r) => r.json()).catch(() => null);
        const line = fresh?.items?.find((i) => i.key === key);
        if (line) item.querySelector('[data-qty-input]').value = line.quantity;
      }
    }

    /* Swap [data-cart-root] from Section Rendering HTML; fetch the section when the event didn't carry it. */
    async refresh(sections) {
      const html = sections?.[this.sectionId] || sections?.['cart-drawer'];
      if (html) { this.render({ [this.sectionId]: html }); return; }
      try {
        const doc = await window.Theme.fetchSection(this.sectionId);
        this.render({ [this.sectionId]: doc.documentElement.outerHTML });
      } catch (err) { console.warn('[cart] refresh failed', err); }
    }

    render(sections) {
      const html = sections?.[this.sectionId];
      if (!html) return;
      const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-cart-root]');
      const current = this.querySelector('[data-cart-root]');
      if (!fresh || !current) return;
      const scroll = current.querySelector('[data-cart-scroll]')?.scrollTop || 0;
      const discountOpen = current.querySelector('details.cart-discount')?.open;
      current.replaceWith(fresh);
      const sc = fresh.querySelector('[data-cart-scroll]');
      if (sc) sc.scrollTop = scroll;
      if (discountOpen) { const d = fresh.querySelector('details.cart-discount'); if (d) d.open = true; }
    }

    restoreFocus(key, selector) {
      if (!key) return;
      const el = this.querySelector(`[data-cart-item][data-key="${CSS.escape(key)}"] ${selector}`);
      if (el) el.focus({ preventScroll: true });
      else this.querySelector('[data-cart-focus-fallback], [data-cart-panel]')?.focus({ preventScroll: true });
    }

    showItemError(item, message) {
      const box = item?.querySelector('[data-item-error]');
      if (!box || !message) return;
      box.textContent = message;
      box.hidden = false;
    }

    setError(message) {
      const box = this.querySelector('[data-cart-error]');
      if (!box) return;
      box.textContent = message;
      box.hidden = !message;
    }

    announce() {
      const status = this.querySelector('[data-cart-status]');
      if (status && this.dataset.updatedMessage) { status.textContent = ''; requestAnimationFrame(() => { status.textContent = this.dataset.updatedMessage; }); }
    }
  }
  customElements.define('cart-items', CartItems);

  class CartDrawer extends CartItems {
    get source() { return 'cart-drawer'; }

    connectedCallback() {
      if (this.dataset.ready) return;
      super.connectedCallback();
      this.panel = this.querySelector('[data-cart-panel]');
      this.addEventListener('click', (e) => { if (e.target.closest('[data-cart-close]')) { e.preventDefault(); this.close(); } });
      document.addEventListener('cart:open', () => this.open());
      document.addEventListener('cart:close', () => this.close());
      document.addEventListener('theme:escape', () => this.close());
      document.addEventListener('overlay:open', (e) => { if (e.detail?.id !== 'cart-drawer') this.close(); });
      document.addEventListener('click', (e) => {
        const toggle = e.target.closest('[data-cart-toggle]');
        if (!toggle || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (window.location.pathname === `${root()}cart`) return; // the cart page is the cart
        e.preventDefault();
        this.trigger = toggle;
        this.open();
      });
    }

    /* Another component changed the cart: render first so cart:open shows fresh content. */
    refresh(sections) {
      this.pending = super.refresh(sections);
      return this.pending;
    }

    async open() {
      if (this.classList.contains('is-open')) return;
      await this.pending;
      this.trigger = this.trigger || document.activeElement;
      document.dispatchEvent(new CustomEvent('overlay:open', { detail: { id: 'cart-drawer' } }));
      this.classList.add('is-open');
      document.querySelectorAll('[data-cart-toggle]').forEach((t) => t.setAttribute('aria-expanded', 'true'));
      window.Theme?.lockScroll?.();
      window.Theme?.trapFocus?.(this.panel, this.panel);
    }

    close() {
      if (!this.classList.contains('is-open')) return;
      this.classList.remove('is-open');
      document.querySelectorAll('[data-cart-toggle]').forEach((t) => t.setAttribute('aria-expanded', 'false'));
      window.Theme?.unlockScroll?.();
      window.Theme?.releaseFocus?.(this.trigger && document.contains(this.trigger) ? this.trigger : null);
      this.trigger = null;
    }
  }
  customElements.define('cart-drawer', CartDrawer);
})();
