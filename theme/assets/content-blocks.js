/* Editorial content blocks: <index-list> cursor-following image, <process-strip> scroll buttons. Owner: C1. */
if (!customElements.get('index-list')) {
  customElements.define('index-list', class extends HTMLElement {
    connectedCallback() {
      this.float = this.querySelector('.index-list__float');
      if (!this.float || !this.float.querySelector('img') || !window.matchMedia('(hover: hover) and (min-width: 769px)').matches) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      this.addEventListener('pointermove', (e) => this.move(e));
      this.addEventListener('pointerleave', () => this.float.classList.remove('is-visible'));
    }
    move(e) {
      const row = e.target.closest('.index-row');
      const img = row && this.float.querySelector(`img[data-index="${row.dataset.index}"]`);
      if (!img) { this.float.classList.remove('is-visible'); return; }
      const box = this.getBoundingClientRect();
      this.float.style.setProperty('--x', `${e.clientX - box.left + 28}px`);
      this.float.style.setProperty('--y', `${e.clientY - box.top - this.float.offsetHeight / 2}px`);
      if (img !== this.active) { this.active?.classList.remove('is-active'); img.classList.add('is-active'); this.active = img; }
      this.float.classList.add('is-visible');
    }
  });
}
if (!customElements.get('process-strip')) {
  customElements.define('process-strip', class extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('.process__track');
      this.buttons = [...this.querySelectorAll('.process__button')];
      if (!this.track) return;
      this.buttons.forEach((b) => b.addEventListener('click', () => {
        const step = this.track.querySelector('.process-step');
        const by = step ? step.offsetWidth + parseFloat(getComputedStyle(this.track).columnGap || 0) : this.track.clientWidth * 0.8;
        this.track.scrollBy({ left: by * Number(b.dataset.dir), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }));
      this.track.addEventListener('scroll', () => this.update(), { passive: true });
      window.addEventListener('resize', () => this.update());
      this.update();
    }
    update() {
      const { scrollLeft, scrollWidth, clientWidth } = this.track;
      const [prev, next] = this.buttons;
      if (prev) prev.disabled = scrollLeft <= 2;
      if (next) next.disabled = scrollLeft + clientWidth >= scrollWidth - 2;
    }
  });
}
