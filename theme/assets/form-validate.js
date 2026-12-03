/*
  Accessible client-side checks for any <form data-validate>. Shopify still validates on the server; this catches mistakes before submit.
  Field rules come from HTML attributes: required, type="email", minlength, maxlength, plus
  data-rule="name|phone" and data-match="#OtherFieldId" (e.g. password confirmation).
  Errors render under the field (aria-invalid + aria-describedby); the first invalid field gets focus on submit.
  A <textarea maxlength data-counter> gets a live "n / max" counter. Strings: window.themeStrings.validation. Owner: C1.
*/
(() => {
  const S = Object.assign({
    required: 'This field is required.', email: 'Enter a valid email address, like name@example.com.',
    name: 'Use letters only (spaces, hyphens and apostrophes are fine).', phone: 'Enter a valid phone number, like 0300 1234567 or +92 300 1234567.',
    min: 'Enter at least [count] characters.', max: 'Use [count] characters or fewer.', match: 'These don’t match.', words: 'Use [count] words or fewer.', counter_words: '[count] / [max] words',
  }, window.themeStrings?.validation || {});
  const fill = (msg, n) => msg.replace('[count]', n);
  const words = (v) => (v.trim().match(/\S+/g) || []).length;
  const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;

  const check = (el) => {
    if (el.disabled || el.type === 'hidden' || el.type === 'submit') return '';
    const raw = el.value; const v = raw.trim();
    if (el.required && !v) return S.required;
    if (!v) return '';
    if (el.type === 'email' && !EMAIL.test(v)) return S.email;
    if (el.dataset.rule === 'name' && !NAME.test(v)) return S.name;
    if (el.dataset.rule === 'phone') {
      const digits = v.replace(/\D/g, '');
      if (!/^[+\d][\d\s()-]*$/.test(v) || digits.length < 10 || digits.length > 13) return S.phone;
    }
    const min = Number(el.getAttribute('minlength')); if (min && v.length < min) return fill(S.min, min);
    const max = Number(el.getAttribute('maxlength')); if (max && raw.length > max) return fill(S.max, max);
    const maxWords = Number(el.dataset.maxWords); if (maxWords && words(v) > maxWords) return fill(S.words, maxWords);
    if (el.dataset.match) { const other = document.querySelector(el.dataset.match); if (other && other.value !== raw) return S.match; }
    return '';
  };

  const show = (el, msg) => {
    const id = `${el.id || el.name}-error`;
    let box = document.getElementById(id);
    const describedBy = (el.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== id);
    if (msg) {
      if (!box) {
        box = document.createElement('p'); box.className = 'field__error'; box.id = id;
        const host = el.closest('[data-field]') || el.parentElement;
        host.insertBefore(box, host.querySelector('.field__counter')); // above the counter when there is one
      }
      box.textContent = msg;
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', [...describedBy, id].join(' '));
    } else {
      box?.remove();
      el.removeAttribute('aria-invalid');
      if (describedBy.length) el.setAttribute('aria-describedby', describedBy.join(' ')); else el.removeAttribute('aria-describedby');
    }
    return !msg;
  };

  // Live counter: words when data-max-words is set (typing stops at the cap), otherwise characters against maxlength.
  const counter = (el) => {
    const maxWords = Number(el.dataset.maxWords); const max = maxWords || Number(el.getAttribute('maxlength')); if (!max) return;
    const out = document.createElement('span'); out.className = 'field__counter'; out.setAttribute('aria-hidden', 'true');
    (el.closest('[data-field]') || el.parentElement).appendChild(out);
    const update = () => {
      if (maxWords && words(el.value) > maxWords) {
        // Keep the first maxWords words (and the text between them); drop the rest, e.g. after a paste.
        const m = el.value.match(new RegExp(`^\\s*(?:\\S+\\s+){${maxWords - 1}}\\S+`));
        if (m) el.value = m[0];
      }
      const n = maxWords ? words(el.value) : el.value.length;
      out.textContent = maxWords ? S.counter_words.replace('[count]', n).replace('[max]', max) : `${n} / ${max}`;
      out.classList.toggle('is-near', n > max * 0.9);
    };
    el.addEventListener('input', update); update();
  };

  const init = (form) => {
    if (form.dataset.validateReady) return;
    form.dataset.validateReady = '1';
    form.noValidate = true;
    const fields = () => [...form.elements].filter((el) => el.matches('input, textarea, select'));
    // Pressing a submit button blurs the field first; showing its error then would push the button away before the click lands.
    // So blur checks wait while a submit button is being pressed; the submit handler validates everything.
    let pressingSubmit = false;
    form.addEventListener('pointerdown', (e) => { if (e.target.closest('[type="submit"]')) { pressingSubmit = true; setTimeout(() => { pressingSubmit = false; }, 600); } });
    fields().forEach((el) => {
      if (el.matches('textarea[data-counter]')) counter(el);
      el.addEventListener('blur', () => { if (pressingSubmit) return; if (el.value.trim() || el.dataset.touched) { el.dataset.touched = '1'; show(el, check(el)); } });
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') show(el, check(el)); });
    });
    form.addEventListener('submit', (e) => {
      let first = null;
      fields().forEach((el) => { el.dataset.touched = '1'; if (!show(el, check(el)) && !first) first = el; });
      if (first) { e.preventDefault(); e.stopImmediatePropagation(); first.focus(); }
    });
  };

  const run = (root = document) => root.querySelectorAll('form[data-validate]').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => run()); else run();
  document.addEventListener('shopify:section:load', (e) => run(e.target));
})();
