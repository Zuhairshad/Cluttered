/* Collection/search toolbar: sort + filters re-render the results via the Section Rendering API. Owner: C3. */
(() => {
  if (window.Facets) return;

  const render = async (section, url) => {
    const results = section.querySelector('[data-collection-results]');
    results?.classList.add('is-loading');
    try {
      const sectionId = section.dataset.sectionId;
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}section_id=${sectionId}`);
      if (!res.ok) throw new Error(res.status);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      for (const sel of ['[data-collection-results]', '[data-facets]', '[data-active-facets]', '[data-results-count]']) {
        const fresh = doc.querySelectorAll(sel);
        section.querySelectorAll(sel).forEach((el, i) => fresh[i] && el.replaceWith(fresh[i]));
      }
      history.replaceState({}, '', url);
      document.dispatchEvent(new CustomEvent('collection:reloaded', { detail: { sectionId } }));
    } catch (e) {
      window.location.href = url;
    }
  };

  const urlFor = (section, form) => {
    const params = new URLSearchParams(form ? new FormData(form) : undefined);
    const sort = section.querySelector('[data-collection-sort]');
    const q = new URLSearchParams(location.search).get('q');
    if (q && !params.has('q')) params.set('q', q);
    if (sort) params.set('sort_by', sort.value);
    // Drop empty price inputs so they don't register as active filters.
    for (const [k, v] of [...params]) if (v === '') params.delete(k);
    return `${location.pathname}?${params}`;
  };

  document.addEventListener('change', (e) => {
    const section = e.target.closest('[data-section-id]');
    if (!section) return;
    if (e.target.matches('[data-collection-sort]')) {
      render(section, urlFor(section, section.querySelector('[data-facets-form]')));
    } else if (e.target.closest('[data-facets-form]')) {
      const form = e.target.closest('[data-facets-form]');
      // Keep sidebar and drawer forms in sync by submitting the one that changed.
      render(section, urlFor(section, form));
    }
  });

  document.addEventListener('click', (e) => {
    const remove = e.target.closest('[data-facet-remove]');
    if (!remove) return;
    const section = remove.closest('[data-section-id]');
    if (!section) return;
    e.preventDefault();
    render(section, remove.getAttribute('href'));
  });

  window.Facets = { render };
})();
