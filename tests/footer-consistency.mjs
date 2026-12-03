#!/usr/bin/env node
/** Every template renders the same single footer (same links, same newsletter, same social icons). Usage: node tests/footer-consistency.mjs [--base URL] */
const base = (process.argv.find((a) => a.startsWith('http')) || 'http://localhost:9400').replace(/\/$/, '');
const paths = ['/', '/collections', '/collections/all', '/collections/rings', '/products/halo-hoops', '/products/stacking-band', '/cart', '/search?q=ring',
  '/pages/about', '/pages/faqs', '/pages/contact', '/pages/customer-care', '/pages/shipping', '/pages/ring-size-guide', '/pages/necklace-size-guide',
  '/pages/bracelet-size-guide', '/pages/press', '/policies/privacy-policy', '/blogs/news', '/blogs/news/how-to-care-for-gold-plated-jewellery',
  '/account/login', '/account/register', '/nope'];
const sig = (html) => {
  const footers = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/g) || [];
  const f = footers[0] || '';
  const links = [...f.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).join(' ');
  return { count: footers.length, standard: /class="sfooter/.test(html), links, newsletter: /FooterNewsletter/.test(f), social: (f.match(/footer__social/g) || []).length };
};
let ref = null; let failed = 0;
for (const p of paths) {
  const res = await fetch(base + p); const s = sig(await res.text());
  if (!ref) ref = s;
  const ok = s.count === 1 && !s.standard && s.links === ref.links && s.newsletter && s.social > 0;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${p} (${res.status})${ok ? '' : ' — ' + JSON.stringify({ count: s.count, standard: s.standard, sameLinks: s.links === ref.links, newsletter: s.newsletter, social: s.social })}`);
}
console.log(`${paths.length - failed}/${paths.length} passed; footer links: ${ref.links.split(' ').length}`);
process.exit(failed ? 1 : 0);
