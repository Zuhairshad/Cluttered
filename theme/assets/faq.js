/* FAQ accordion: animates height between 0 and the content's scroll height, then releases to auto. Owner: C1. */
(() => {
  const init = (root) => {
    if (root.dataset.faqReady) return;
    root.dataset.faqReady = '1';
    root.addEventListener('click', (e) => {
      const trigger = e.target.closest('.faq__trigger');
      if (!trigger) return;
      const item = trigger.closest('.faq__item');
      const content = item.querySelector('.faq__content');
      const open = trigger.getAttribute('aria-expanded') !== 'true';
      trigger.setAttribute('aria-expanded', String(open));
      // Layout height of the inner block (offsetHeight ignores its translateY, which scrollHeight would add and overshoot by 40px).
      const full = content.firstElementChild.offsetHeight;
      if (open) {
        item.classList.add('is-open');
        content.style.height = `${full}px`;
        const done = () => { if (trigger.getAttribute('aria-expanded') === 'true') content.style.height = 'auto'; };
        content.addEventListener('transitionend', done, { once: true });
        if (window.Theme?.prefersReducedMotion?.()) done();
      } else {
        content.style.height = `${full}px`;
        content.offsetHeight; // commit the start height before collapsing
        item.classList.remove('is-open');
        content.style.height = '0px';
      }
    });
  };
  const run = () => document.querySelectorAll('[data-faq]').forEach(init);
  run();
  document.addEventListener('shopify:section:load', run);
})();
/* Topic nav: highlight the topic currently in view. */
(() => {
  const links = [...document.querySelectorAll('[data-faq-nav]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove('is-active'));
      byId.get(e.target.id)?.classList.add('is-active');
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
})();
