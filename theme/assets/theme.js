/* Shared helpers. Owner: Claude 1 (lead). Contracts: coordination/COMPONENT_CONTRACTS.md */
(() => {
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  let trapped = null;

  const Theme = (window.Theme = window.Theme || {});

  /** Trap Tab focus inside `container` and focus `initial` (or the first focusable). */
  Theme.trapFocus = (container, initial) => {
    Theme.releaseFocus();
    const onKey = (e) => {
      if (e.key !== 'Tab') return;
      const items = [...container.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    trapped = { onKey };
    (initial || container.querySelector(FOCUSABLE) || container).focus({ preventScroll: true });
  };
  Theme.releaseFocus = (returnTo) => {
    if (trapped) document.removeEventListener('keydown', trapped.onKey);
    trapped = null;
    if (returnTo) returnTo.focus({ preventScroll: true });
  };

  /** Lock page scroll while a drawer/modal is open (counted, so nested overlays work). */
  let locks = 0;
  Theme.lockScroll = () => { if (locks++ === 0) document.body.classList.add('overflow-hidden'); };
  Theme.unlockScroll = () => { if (locks > 0 && --locks === 0) document.body.classList.remove('overflow-hidden'); };

  /** Fetch a section via the Section Rendering API and return the parsed Document. */
  Theme.fetchSection = async (sectionId, url = window.location.pathname + window.location.search) => {
    const u = new URL(url, window.location.origin);
    u.searchParams.set('section_id', sectionId);
    const res = await fetch(u, { headers: { Accept: 'text/html' } });
    if (!res.ok) throw new Error(`Section ${sectionId}: ${res.status}`);
    return new DOMParser().parseFromString(await res.text(), 'text/html');
  };

  Theme.debounce = (fn, wait = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), wait); }; };

  Theme.prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Close the topmost open overlay on Escape: overlays listen for `theme:escape` on document. */
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.dispatchEvent(new CustomEvent('theme:escape')); });
})();
