/* Predictive search for the header search bar (markup: C2's header; results: sections/predictive-search). Owner: C3.
   Hooks: input[data-predictive-search-input] and its form's sibling [data-predictive-search-results]. */
(() => {
  if (window.PredictiveSearch) return;
  window.PredictiveSearch = true;
  const DEBOUNCE = 400; // reference fires its first request ~430ms after typing
  const cache = new Map();
  let controller;
  let timer;

  const resultsFor = (input) =>
    input.closest('[data-header-search], form')?.parentElement?.querySelector('[data-predictive-search-results]') ||
    document.querySelector('[data-predictive-search-results]');

  const options = (box) => [...box.querySelectorAll('[role="option"]')];

  const setExpanded = (input, box, open) => {
    input.setAttribute('aria-expanded', String(open));
    box.classList.toggle('is-open', open);
    document.body.classList.toggle('predictive-open', open);
  };

  const close = (input, box) => {
    controller?.abort();
    box.innerHTML = '';
    input.removeAttribute('aria-activedescendant');
    setExpanded(input, box, false);
  };

  const show = (input, box, html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const fresh = doc.getElementById('PredictiveSearchResults');
    if (!fresh) return close(input, box);
    box.replaceChildren(fresh);
    input.removeAttribute('aria-activedescendant');
    setExpanded(input, box, true);
  };

  const query = async (input) => {
    const box = resultsFor(input);
    if (!box) return;
    const q = input.value.trim();
    if (!q) return close(input, box);
    if (cache.has(q)) return show(input, box, cache.get(q));
    controller?.abort();
    controller = new AbortController();
    box.setAttribute('aria-busy', 'true');
    const root = window.Shopify?.routes?.root || '/';
    const params = new URLSearchParams({ q, 'resources[type]': 'query,collection,product', 'resources[limit]': '3', 'resources[limit_scope]': 'each', section_id: 'predictive-search' });
    try {
      const res = await fetch(`${root}search/suggest?${params}`, { signal: controller.signal });
      if (!res.ok) throw new Error(String(res.status));
      const html = await res.text();
      cache.set(q, html);
      if (input.value.trim() === q) show(input, box, html);
    } catch (e) {
      if (e.name !== 'AbortError') close(input, box);
    } finally {
      box.removeAttribute('aria-busy');
    }
  };

  const prepare = (input) => {
    if (input.dataset.predictiveReady) return;
    input.dataset.predictiveReady = '1';
    const box = resultsFor(input);
    if (!box) return;
    box.id ||= 'PredictiveSearchBox';
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', box.id);
    input.setAttribute('aria-expanded', 'false');
    box.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the input while clicking a result
  };

  document.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-predictive-search-input]')) prepare(e.target); });

  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!input.matches?.('[data-predictive-search-input]')) return;
    prepare(input);
    clearTimeout(timer);
    if (!input.value.trim()) return close(input, resultsFor(input));
    timer = setTimeout(() => query(input), DEBOUNCE);
  });

  /* Arrow keys move through options; Enter follows the active one, otherwise the form submits normally. */
  document.addEventListener('keydown', (e) => {
    const input = e.target;
    if (!input.matches?.('[data-predictive-search-input]')) return;
    const box = resultsFor(input);
    const list = box ? options(box) : [];
    if (!list.length) return;
    const current = list.findIndex((o) => o.getAttribute('aria-selected') === 'true');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (current + 1) % list.length : (current - 1 + list.length) % list.length;
      list.forEach((o, i) => o.setAttribute('aria-selected', String(i === next)));
      input.setAttribute('aria-activedescendant', list[next].id);
      list[next].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && current > -1) {
      e.preventDefault();
      list[current].querySelector('a')?.click();
    }
  });

  /* The header owns opening/closing the bar; clear results when it closes. */
  document.addEventListener('overlay:open', (e) => {
    if (e.detail?.id === 'header-search') return;
    document.querySelectorAll('[data-predictive-search-input]').forEach((input) => { const box = resultsFor(input); if (box) close(input, box); });
  });
  document.addEventListener('theme:escape', () => {
    document.querySelectorAll('[data-predictive-search-input]').forEach((input) => { const box = resultsFor(input); if (box) close(input, box); });
  });
})();
