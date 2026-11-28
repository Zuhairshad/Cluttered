/* Homepage behaviour. Owner: C2.
   Featured collection: on the ≤767 scroller, prev/next step one card and a counter shows the visible range. */
(() => {
  const initFeatured = (root) => {
    const track = root.querySelector('[data-featured-track]');
    const prev = root.querySelector('[data-featured-prev]');
    const next = root.querySelector('[data-featured-next]');
    const count = root.querySelector('[data-featured-count]');
    if (!track || !prev || !next || root.dataset.featuredReady) return;
    root.dataset.featuredReady = 'true';
    const items = () => [...track.children];

    const update = () => {
      const list = items();
      if (!list.length) return;
      const step = list.length > 1 ? list[1].offsetLeft - list[0].offsetLeft : list[0].offsetWidth;
      const first = Math.round(track.scrollLeft / (step || 1));
      const perView = Math.max(1, Math.floor((track.clientWidth + 1) / (step || 1)));
      const to = Math.min(list.length, first + perView);
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
      /* Language-neutral counter: "1–2 / 6". */
      if (count) count.textContent = `${first + 1}–${to} / ${list.length}`;
    };
    const go = (dir) => {
      const list = items();
      const step = list.length > 1 ? list[1].offsetLeft - list[0].offsetLeft : track.clientWidth;
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: dir * step, behavior: smooth ? 'smooth' : 'auto' });
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', () => window.requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  };

  const init = (scope = document) => scope.querySelectorAll('[data-featured]').forEach(initFeatured);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
  document.addEventListener('shopify:section:load', (e) => init(e.target));
})();
