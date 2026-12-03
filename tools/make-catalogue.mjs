/**
 * Generates the placeholder jewellery catalogue for the local preview:
 * tools/preview/data/store.json + tools/preview/data/images/*.webp.
 * Images are original abstract SVG renders (no reference-brand assets).
 *
 *   node tools/make-catalogue.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'preview', 'data');
const IMG = path.join(DIR, 'images');
fs.mkdirSync(IMG, { recursive: true });

/* Product art mimics jewellery packshots: square, near-white ground, metal-toned piece (reference photos are 1080×1080 on white). */
const TONES = { gold: ['#F7F5F2', '#C9A45C'], silver: ['#F6F6F6', '#9FA2A7'], rose: ['#F8F4F2', '#C98F7D'], pearl: ['#F7F6F3', '#CDBFAE'] };
const SHAPES = {
  earrings: (c) => `<circle cx="360" cy="500" r="110" fill="none" stroke="${c}" stroke-width="24"/><circle cx="640" cy="500" r="110" fill="none" stroke="${c}" stroke-width="24"/>`,
  necklaces: (c) => `<path d="M240 220 Q500 820 760 220" fill="none" stroke="${c}" stroke-width="12"/><circle cx="500" cy="640" r="44" fill="${c}"/>`,
  rings: (c) => `<circle cx="500" cy="540" r="160" fill="none" stroke="${c}" stroke-width="38"/><circle cx="500" cy="360" r="42" fill="#fff" stroke="${c}" stroke-width="8"/>`,
  bracelets: (c) => `<ellipse cx="500" cy="500" rx="260" ry="135" fill="none" stroke="${c}" stroke-width="28"/>`,
  sets: (c) => `<path d="M270 200 Q500 660 730 200" fill="none" stroke="${c}" stroke-width="11"/><circle cx="300" cy="780" r="56" fill="none" stroke="${c}" stroke-width="16"/><circle cx="700" cy="780" r="56" fill="none" stroke="${c}" stroke-width="16"/>`,
};
async function art(file, kind, tone, alt) {
  const [bg, fg] = TONES[tone];
  // The second image is a "styled" variant: tinted ground and a slight rotation, standing in for lifestyle shots.
  const svg = alt
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="${fg}" opacity=".22"/><g transform="rotate(-12 500 500)">${SHAPES[kind](fg)}</g></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="${bg}"/>${SHAPES[kind](fg)}</svg>`;
  await sharp(Buffer.from(svg)).flatten({ background: '#ffffff' }).webp({ quality: 80 }).toFile(path.join(IMG, file));
  return { url: `/images/${file}`, altText: '', width: 1000, height: 1000 };
}
async function banner(file, w, h, tone, label) {
  const [bg, fg] = TONES[tone];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${fg}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * 0.7}" cy="${h * 0.5}" r="${h * 0.28}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${h * 0.02}"/><text x="${w * 0.06}" y="${h * 0.9}" font-family="Helvetica" font-size="${h * 0.035}" fill="#fff" fill-opacity=".7">${label}</text></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(path.join(IMG, file));
}

const CATS = {
  earrings: ['Halo Hoops', 'Lune Studs', 'Drop Pearl Earrings', 'Twist Huggies', 'Petal Studs', 'Orbit Drops', 'Mini Hoops', 'Starlit Ear Cuff'],
  necklaces: ['Solitaire Pendant', 'Herringbone Chain', 'Pearl Choker', 'Initial Necklace', 'Layered Chain', 'Coin Pendant'],
  rings: ['Stacking Band', 'Signet Ring', 'Halo Ring', 'Twisted Band', 'Open Pearl Ring', 'Dome Ring'],
  bracelets: ['Tennis Bracelet', 'Cuff Bangle', 'Paperclip Bracelet', 'Charm Bracelet', 'Bead Bracelet'],
  sets: ['Bridal Set', 'Everyday Set', 'Pearl Gift Set'],
};
const PRICE = { earrings: 2490, necklaces: 3990, rings: 2290, bracelets: 3290, sets: 6990 };
const TONE_ORDER = ['gold', 'silver', 'rose', 'pearl'];
/*
 * SEO catalogue copy, keyed by product title. Every factual claim must match docs/CONTENT_FACTS.md
 * (materials, nickel-free, 6-month plating warranty, US ring sizes 6/7/8, water/tarnish resistance, gift box).
 *   intro    opening paragraph (40–70 words)
 *   details  <li> items after the material line (dimension, closure, care/fit facts)
 *   noun     search phrase used in image alt text ("hoop earrings")
 *   material optional override of the tone-derived material line (pearl pieces)
 *   seo      { title ≤ 60 chars, no brand; description 140–155 chars }
 */
const NICKEL = 'Nickel-free and hypoallergenic';
const WATER = 'Water- and tarnish-resistant for daily wear';
const RING_SIZES = 'US sizes 6, 7 and 8 (inner diameter 16.5, 17.3 and 18.1 mm)';
const COPY = {};
// Earrings
COPY['Halo Hoops'] = {
  noun: 'hoop earrings',
  intro: 'Halo Hoops are the gold hoop earrings you reach for without thinking: a smooth, rounded tube in a mid-size hoop that sits close to the face. Wear them to the office, to a family dinner or with a weekend kurta. They also come in silver tone for cooler outfits.',
  details: ['Hoop diameter 25 mm, tube width 3 mm', 'Hinged click-top closure', NICKEL, WATER],
  seo: { title: 'Halo Hoops – Gold Hoop Earrings', description: 'Halo Hoops: 25 mm gold hoop earrings in 18k gold-plated or silver-tone stainless steel. Nickel-free for daily wear. Cash on delivery across Pakistan.' },
};
COPY['Lune Studs'] = {
  noun: 'crescent stud earrings',
  intro: 'Small crescent studs in a soft rose gold finish, Lune Studs are the kind of minimalist stud earrings that suit a second piercing as easily as a first. The curved moon shape catches the light without shouting, so they work from early lectures right through to late dinners.',
  details: ['Crescent measures 9 mm', 'Push-back butterfly closure', NICKEL, WATER],
  seo: { title: 'Lune Studs – Rose Gold Crescent Stud Earrings', description: 'Lune Studs: minimalist rose gold crescent stud earrings, nickel-free and gentle on sensitive ears. Shop online with cash on delivery across Pakistan.' },
};
COPY['Drop Pearl Earrings'] = {
  noun: 'pearl drop earrings',
  material: 'Shell pearls on stainless steel posts',
  intro: 'A single round shell pearl hangs from a fine post on these pearl drop earrings, moving gently as you turn your head. They bring quiet polish to wedding guest outfits, Eid dressing and plain office shirts alike, and pair neatly with the Pearl Choker.',
  details: ['8 mm shell pearl, 22 mm total drop', 'Butterfly back closure', NICKEL, 'Arrives in a gift box'],
  seo: { title: 'Drop Pearl Earrings – Shell Pearl Drops', description: 'Elegant shell pearl drop earrings for weddings, Eid and office wear. Nickel-free, hypoallergenic and gift-boxed. Cash on delivery across Pakistan.' },
};
COPY['Twist Huggies'] = {
  noun: 'huggie earrings',
  intro: 'Twist Huggies hug the lobe in a tight, rope-textured loop that reads as more detailed than a plain hoop. These small huggie earrings are easy to wear every day and stack well beside studs in a second or third piercing. Choose gold or silver tone.',
  details: ['Inner diameter 10 mm', 'Hinged click closure', NICKEL, WATER],
  seo: { title: 'Twist Huggies – Small Huggie Earrings', description: 'Twist Huggies: small rope-twist huggie earrings in gold or silver tone stainless steel. Nickel-free and made to stack. Free delivery on prepaid orders.' },
};
COPY['Petal Studs'] = {
  noun: 'flower stud earrings',
  intro: 'Five rounded petals form a tiny flower on these silver-tone flower stud earrings. They are a sweet, low-key choice for school runs, university days or a gentle first pair for most sensitive ears, and they look just as good tucked under a dupatta as with a high ponytail.',
  details: ['Flower measures 8 mm across, with a short post', 'Push-back butterfly closure', NICKEL, WATER],
  seo: { title: 'Petal Studs – Silver Flower Stud Earrings', description: 'Petal Studs: dainty silver-tone flower stud earrings in nickel-free stainless steel, made for everyday wear. Cash on delivery across Pakistan.' },
};
COPY['Orbit Drops'] = {
  noun: 'drop earrings',
  intro: 'Orbit Drops pair a small stud with a free-swinging open circle, giving you rose gold drop earrings that move without feeling heavy. Wear them with an open neckline for evening events, or let them lift a simple lawn suit during the day.',
  details: ['Circle diameter 15 mm, total drop 30 mm from the lobe', 'Butterfly back closure', NICKEL, WATER],
  seo: { title: 'Orbit Drops – Rose Gold Drop Earrings', description: 'Orbit Drops: lightweight rose gold drop earrings with an open circle that moves as you do. Nickel-free and hypoallergenic. Free delivery on prepaid orders.' },
};
COPY['Mini Hoops'] = {
  noun: 'small hoop earrings',
  intro: 'If larger hoops feel like too much, Mini Hoops keep the shape and lose the bulk. These small hoop earrings sit snugly on the lobe in gold or silver tone, making them an easy everyday pair for work, travel and long days out.',
  details: ['Hoop diameter 12 mm, tube width 2 mm', 'Hinged click-top closure', NICKEL, WATER],
  seo: { title: 'Mini Hoops – Small Gold Hoop Earrings', description: 'Mini Hoops: 12 mm small hoop earrings in gold or silver tone, nickel-free and comfortable all day. Shop online with cash on delivery across Pakistan.' },
};
COPY['Starlit Ear Cuff'] = {
  noun: 'ear cuff',
  intro: 'No extra piercing needed: the Starlit Ear Cuff slides onto the middle of the ear and stays put with a gentle squeeze. A row of tiny star-shaped details gives this gold ear cuff a little sparkle for parties, and one is all you need for an off-balance look.',
  details: ['Cuff width 3 mm, fits the mid-ear', 'Open cuff that adjusts with a light squeeze', NICKEL],
  seo: { title: 'Starlit Ear Cuff – Gold Ear Cuff, No Piercing', description: 'Starlit Ear Cuff: a gold ear cuff with star details that needs no piercing. 18k gold-plated and nickel-free. Cash on delivery across Pakistan.' },
};
// Necklaces
COPY['Solitaire Pendant'] = {
  noun: 'solitaire pendant necklace',
  intro: 'A single round clear stone in a four-prong setting hangs from a fine cable chain on this solitaire pendant necklace. It is understated enough for daily wear and polished enough for a nikkah or mehndi, and it makes a thoughtful birthday or anniversary gift.',
  details: ['Chain length 40 cm + 5 cm extender', 'Pendant 6 mm across', 'Lobster clasp', NICKEL],
  seo: { title: 'Solitaire Pendant – Gold Pendant Necklace', description: 'Solitaire Pendant: a dainty pendant necklace in 18k gold-plated or silver-tone stainless steel, ideal for gifting. Cash on delivery across Pakistan.' },
};
COPY['Herringbone Chain'] = {
  noun: 'herringbone chain necklace',
  intro: 'Flat, closely woven links give the Herringbone Chain its liquid shine, lying smooth against the collarbone instead of twisting. This rose gold herringbone chain necklace looks considered on its own with a crew neck and layers well under a longer pendant.',
  details: ['Chain length 42 cm + 5 cm extender, width 4 mm', 'Lobster clasp', NICKEL, WATER],
  seo: { title: 'Herringbone Chain – Rose Gold Chain Necklace', description: 'Herringbone Chain: a flat, liquid-shine rose gold chain necklace that lies smooth and layers well. Nickel-free. Free delivery on prepaid orders.' },
};
COPY['Pearl Choker'] = {
  noun: 'pearl choker necklace',
  material: 'Shell pearls with a stainless steel clasp',
  intro: 'Evenly sized shell pearls strung close together make this pearl choker necklace a classic that sits right at the base of the neck. Wear it with formal shalwar kameez, a black dress or a crisp white shirt; it photographs beautifully at weddings and graduations.',
  details: ['6 mm shell pearls, length 36 cm + 5 cm extender', 'Lobster clasp', NICKEL, 'Arrives in a gift box'],
  seo: { title: 'Pearl Choker – Shell Pearl Choker Necklace', description: 'Pearl Choker: a classic shell pearl choker necklace for weddings, Eid and formal wear, with a 5 cm extender. Cash on delivery across Pakistan.' },
};
COPY['Initial Necklace'] = {
  noun: 'initial necklace',
  intro: 'A neat block-letter charm on a delicate chain makes this initial necklace a personal piece to keep for yourself or give to a sister, friend or mother. Wear it alone with everyday tops or layer it with a longer chain; it comes in gold or silver tone.',
  details: ['Chain length 40 cm + 5 cm extender', 'Letter charm 10 mm tall', 'Lobster clasp', NICKEL],
  seo: { title: 'Initial Necklace – Gold Letter Necklace', description: 'Initial Necklace: a dainty letter charm necklace in gold or silver tone, nickel-free and gift-boxed. A personal present with cash on delivery in Pakistan.' },
};
COPY['Layered Chain'] = {
  noun: 'layered necklace',
  intro: 'Two fine chains at different lengths, joined on one clasp, give the Layered Chain an effortless stacked look without any of the tangling. This silver-tone layered necklace fills an open neckline nicely and suits casual weekends, brunch and relaxed office days.',
  details: ['Lengths 40 cm and 45 cm, plus a 5 cm extender', 'Single lobster clasp keeps both strands aligned', NICKEL, WATER],
  seo: { title: 'Layered Chain – Silver Layered Necklace', description: 'Layered Chain: a tangle-free silver-tone layered necklace with two chains on one clasp. Nickel-free stainless steel. Free delivery on prepaid orders.' },
};
COPY['Coin Pendant'] = {
  noun: 'coin pendant necklace',
  intro: 'The Coin Pendant takes a vintage idea, a small hammered disc on a fine chain, and gives it a soft rose gold finish. Wear this coin pendant necklace short at the collarbone, or pair it with the Herringbone Chain for a layered look over a plain kurta.',
  details: ['Chain length 45 cm + 5 cm extender', 'Coin 14 mm across', 'Lobster clasp', NICKEL],
  seo: { title: 'Coin Pendant – Rose Gold Coin Necklace', description: 'Coin Pendant: a vintage-inspired rose gold coin pendant necklace on a fine chain, nickel-free and easy to layer. Cash on delivery across Pakistan.' },
};
// Rings
COPY['Stacking Band'] = {
  noun: 'stackable ring',
  intro: 'Slim and smooth, the Stacking Band is the stackable ring to build around: wear one alone or line up three across a finger. Mix gold and silver tone together for a modern look, or keep it simple with a single band on your index finger.',
  details: ['Band width 2 mm', 'Polished finish with a comfort-fit inner edge', NICKEL, RING_SIZES],
  seo: { title: 'Stacking Band – Stackable Ring in Gold & Silver', description: 'Stacking Band: a slim 2 mm stackable ring in gold or silver tone, US sizes 6 to 8. Nickel-free stainless steel. Cash on delivery across Pakistan.' },
};
COPY['Signet Ring'] = {
  noun: 'signet ring',
  intro: 'A flat oval face and a softly tapered band give this gold signet ring a classic, slightly bold feel. It looks sharp on the little or index finger beside a watch, and it brings weight to otherwise minimal jewellery without needing anything else.',
  details: ['Oval face 10 x 8 mm, band tapers to 2 mm', 'Smooth polished face', NICKEL, RING_SIZES],
  seo: { title: 'Signet Ring – Gold Signet Ring for Women', description: 'Signet Ring: a classic gold signet ring with a polished oval face, 18k gold-plated and nickel-free in US sizes 6 to 8. Free delivery on prepaid orders.' },
};
COPY['Halo Ring'] = {
  noun: 'halo ring',
  intro: 'A centre stone framed by a ring of smaller stones gives the Halo Ring its bright, vintage-inspired face. In silver tone it suits cooler colours and evening wear, and it works as a promise ring or as a small statement for dinners out.',
  details: ['Face 9 mm across, band width 2 mm', 'Clear stones in a halo setting', NICKEL, RING_SIZES],
  seo: { title: 'Halo Ring – Silver Halo Ring', description: 'Halo Ring: a vintage-inspired silver-tone halo ring with a bright centre stone, nickel-free in US sizes 6, 7 and 8. Cash on delivery across Pakistan.' },
};
COPY['Twisted Band'] = {
  noun: 'twisted band ring',
  intro: 'Two strands wound together give the Twisted Band a rope-like texture that catches the light from every angle. This twisted ring is a natural partner for the Stacking Band, and it is easy to wear daily on its own in gold or silver tone.',
  details: ['Band width 2.5 mm', 'Rope-twist texture with a polished finish', NICKEL, RING_SIZES],
  seo: { title: 'Twisted Band – Twisted Ring in Gold & Silver', description: 'Twisted Band: a rope-texture twisted ring in gold or silver tone that stacks beautifully. Nickel-free, US sizes 6 to 8. Free delivery on prepaid orders.' },
};
COPY['Open Pearl Ring'] = {
  noun: 'open pearl ring',
  material: 'Shell pearl on a stainless steel band',
  intro: 'One shell pearl sits at the end of an open, gently curving band, so the Open Pearl Ring looks modern rather than formal. Wear this pearl ring for everyday elegance at work or with festive outfits, where it pairs well with the Drop Pearl Earrings.',
  details: ['6 mm shell pearl', 'Band width 1.5 mm, open-ended design', NICKEL, RING_SIZES],
  seo: { title: 'Open Pearl Ring – Shell Pearl Ring', description: 'Open Pearl Ring: a modern shell pearl ring on an open band, nickel-free and hypoallergenic in US sizes 6, 7 and 8. Cash on delivery across Pakistan.' },
};
COPY['Dome Ring'] = {
  noun: 'dome ring',
  intro: 'Rounded and highly polished, the Dome Ring has a chunky, sculptural profile that makes a statement on its own. This gold dome ring is the one to wear with rolled sleeves and a simple watch, and it lifts a plain outfit for evenings out.',
  details: ['Dome 8 mm wide at the top', 'Smooth high-polish finish', NICKEL, RING_SIZES],
  seo: { title: 'Dome Ring – Chunky Gold Statement Ring', description: 'Dome Ring: a chunky gold statement ring with a high-polish dome, 18k gold-plated and nickel-free in US sizes 6 to 8. Cash on delivery across Pakistan.' },
};
// Bracelets
COPY['Tennis Bracelet'] = {
  noun: 'tennis bracelet',
  intro: 'A continuous line of small clear stones in individual settings makes this tennis bracelet the piece for weddings, engagements and formal dinners. It sits flat on the wrist and moves easily, and it looks just as right stacked with a watch on an ordinary workday.',
  details: ['Length 16.5 cm + 3 cm extender', 'Stones 3 mm across', 'Lobster clasp', NICKEL],
  seo: { title: 'Tennis Bracelet – Gold & Silver Tennis Bracelet', description: 'Tennis Bracelet: a classic line of clear stones in gold or silver tone for weddings and everyday stacking. Nickel-free. Cash on delivery across Pakistan.' },
};
COPY['Cuff Bangle'] = {
  noun: 'cuff bangle',
  intro: 'The Cuff Bangle is a smooth, open rose gold band that slips on from the side of the wrist, with no clasp to fumble. Wear this cuff bangle alone for a clean look, or stack it alongside your favourite bangles during wedding season.',
  details: ['Inner diameter 6 cm, width 4 mm', 'Open cuff, gently adjustable', NICKEL, WATER],
  seo: { title: 'Cuff Bangle – Rose Gold Cuff Bracelet', description: 'Cuff Bangle: a smooth, open rose gold cuff bangle that slips on with no clasp. Nickel-free, water- and tarnish-resistant. Free delivery on prepaid orders.' },
};
COPY['Paperclip Bracelet'] = {
  noun: 'paperclip chain bracelet',
  material: 'Stainless steel paperclip chain with shell pearl accents',
  intro: 'Long, flat paperclip links are broken up by small shell pearls on this paperclip chain bracelet, mixing a modern chain with a softer detail. It is light enough for everyday wear and an easy upgrade for brunch, office days or a casual mehndi.',
  details: ['Length 16.5 cm + 3 cm extender', 'Links 10 mm long, pearls 4 mm', 'Lobster clasp', NICKEL],
  seo: { title: 'Paperclip Bracelet – Pearl Chain Bracelet', description: 'Paperclip Bracelet: a modern paperclip chain bracelet with shell pearl accents, light and nickel-free for daily wear. Cash on delivery across Pakistan.' },
};
COPY['Charm Bracelet'] = {
  noun: 'charm bracelet',
  intro: 'Small heart, star and moon charms hang from a fine cable chain on this charm bracelet, giving it a playful movement as you go. It makes an easy birthday or Eid gift for a sister or best friend, and it arrives in a gift box ready to give.',
  details: ['Length 16.5 cm + 3 cm extender', 'Three charms, 6–8 mm each', 'Lobster clasp', NICKEL],
  seo: { title: 'Charm Bracelet – Heart, Star & Moon Charms', description: 'Charm Bracelet: a dainty bracelet with heart, star and moon charms in gold or silver tone. Nickel-free and gift-boxed. Free delivery on prepaid orders.' },
};
COPY['Bead Bracelet'] = {
  noun: 'beaded bracelet',
  intro: 'Polished silver-tone beads spaced evenly along a fine chain give the Bead Bracelet a clean, minimal shine. This beaded bracelet is slim enough to wear every day and stacks neatly with a watch, a cuff or the Tennis Bracelet whenever you want a little more on the wrist.',
  details: ['Length 16.5 cm + 3 cm extender', '3 mm polished beads spaced along the chain', 'Lobster clasp', NICKEL],
  seo: { title: 'Bead Bracelet – Silver Beaded Bracelet', description: 'Bead Bracelet: a slim silver-tone beaded bracelet that stacks with watches and cuffs. Nickel-free and tarnish-resistant. Cash on delivery across Pakistan.' },
};
// Sets
COPY['Bridal Set'] = {
  noun: 'bridal jewellery set',
  intro: 'Made for brides who prefer light, modern pieces to heavy traditional sets, this bridal jewellery set pairs a fine gold necklace with matching earrings. Wear it for the nikkah, a walima or as bridesmaid jewellery, and keep wearing it long after the wedding.',
  details: ['Necklace 40 cm + 5 cm extender; earrings 30 mm drop', 'Lobster clasp and butterfly backs', NICKEL, 'Arrives in a gift box'],
  seo: { title: 'Bridal Set – Gold Bridal Jewellery Set', description: 'Bridal Set: a light, modern gold bridal jewellery set with necklace and matching earrings for the nikkah or walima. Cash on delivery across Pakistan.' },
};
COPY['Everyday Set'] = {
  noun: 'jewellery set',
  intro: 'The Everyday Set takes the guesswork out of getting dressed: a fine gold chain with a small pendant and a pair of matching huggie hoops. This gold jewellery set is made for daily wear, from office to evening, and makes a ready-made gift for graduations or new jobs.',
  details: ['Necklace 40 cm + 5 cm extender; hoops 12 mm', 'Lobster clasp and hinged click closure', NICKEL, 'Arrives in a gift box'],
  seo: { title: 'Everyday Set – Gold Necklace & Earring Set', description: 'Everyday Set: a gold necklace and huggie earring set for daily wear, 18k gold-plated and nickel-free. A ready-made gift. Free delivery on prepaid orders.' },
};
COPY['Pearl Gift Set'] = {
  noun: 'pearl jewellery gift set',
  material: '18k gold-plated stainless steel with shell pearls; 6-month plating warranty',
  intro: 'A shell pearl pendant on a gold chain and a pair of matching pearl studs, presented together, make this pearl jewellery gift set an easy choice for birthdays, Mother’s Day or Eid. The soft pairing of pearl and gold suits both formal and everyday outfits.',
  details: ['Necklace 40 cm + 5 cm extender; 8 mm pearl pendant, 6 mm studs', 'Lobster clasp and butterfly backs', NICKEL, 'Arrives in a gift box'],
  seo: { title: 'Pearl Gift Set – Pearl Necklace & Earrings', description: 'Pearl Gift Set: a shell pearl pendant and matching studs in 18k gold-plated steel, gift-boxed for birthdays and Eid. Cash on delivery across Pakistan.' },
};

const MATERIAL = { gold: '18k gold-plated stainless steel', silver: 'silver-tone stainless steel', rose: 'rose-gold-plated stainless steel' };
const TONE_ADJ = { gold: 'gold', silver: 'silver-tone', rose: 'rose gold', pearl: 'shell pearl' };
function materialLine(c, tones) {
  if (c.material) return c.material;
  if (tones.length > 1) return `Available in ${tones.map((t) => MATERIAL[t]).join(' or ').replace(/ stainless steel or /, ' or ')}`;
  const m = MATERIAL[tones[0]];
  return `${m[0].toUpperCase()}${m.slice(1)}${tones[0] === 'silver' ? '' : '; 6-month plating warranty'}`;
}
function DESC(title, tones) {
  const c = COPY[title];
  if (!c) throw new Error(`No catalogue copy for "${title}"`);
  const items = [materialLine(c, tones), ...c.details];
  return `<p>${c.intro}</p><h2>Details</h2><ul>${items.map((li) => `<li>${li}</li>`).join('')}</ul>`;
}
const plain = (html) => html.replace(/<\/(p|li)>/g, '. ').replace(/<\/h3>/g, ': ').replace(/<[^>]+>/g, '').replace(/\.\.\s/g, '. ').replace(/\s+/g, ' ').trim();
function altFor(title, tone, styled) {
  const noun = COPY[title].noun;
  const adj = tone === 'pearl' && noun.includes('pearl') ? 'shell' : TONE_ADJ[tone];
  return `${title} ${adj} ${noun}${styled ? ', styled detail' : ' on white'}`;
}

/* Collection copy: plain description is derived from descriptionHtml. */
const COLLECTION_COPY = {
  earrings: {
    title: 'Earrings',
    html: '<p>Earrings for every day and every occasion, from small studs and huggies to everyday hoops and pearl drops. Shop earrings online in Pakistan in 18k gold-plated, silver-tone and rose-gold-plated stainless steel, all nickel-free and hypoallergenic for most sensitive ears.</p><p>Every order ships in a gift box, with cash on delivery available nationwide.</p>',
    seo: { title: 'Earrings Online in Pakistan – Studs, Hoops & Huggies', description: 'Shop earrings online in Pakistan: gold hoops, huggies, studs and pearl drops in nickel-free stainless steel. Cash on delivery across Pakistan.' },
  },
  necklaces: {
    title: 'Necklaces',
    html: '<p>Fine chains, pendants and pearls designed to layer or wear alone. Our gold-plated necklaces, silver-tone chains and shell pearl chokers come with an extender, so one piece works with a crew neck, an open collar or a festive neckline.</p><p>Nickel-free, water- and tarnish-resistant for daily wear, and delivered across Pakistan in a gift box.</p>',
    seo: { title: 'Gold-Plated Necklaces, Pendants & Pearl Chokers', description: 'Gold-plated necklaces, pendants, layered chains and pearl chokers, nickel-free and made for daily wear. Free delivery on prepaid orders in Pakistan.' },
  },
  rings: {
    title: 'Rings',
    html: '<p>Stackable bands, signet rings and sculptural domes: rings for women who wear their jewellery every day. Choose 18k gold-plated or silver-tone stainless steel, or a shell pearl, all nickel-free and hypoallergenic.</p><p>Every style comes in US sizes 6, 7 and 8. Not sure of your size? Measure a ring you already own: the inner diameters are 16.5, 17.3 and 18.1 mm.</p>',
    seo: { title: 'Rings for Women – Stackable, Signet & Pearl Rings', description: 'Rings for women: stackable bands, signet, halo and pearl rings in nickel-free stainless steel, US sizes 6, 7 and 8. Cash on delivery across Pakistan.' },
  },
  bracelets: {
    title: 'Bracelets',
    html: '<p>Tennis bracelets for weddings, cuffs for stacking and fine chains for every day. Each bracelet is nickel-free and hypoallergenic, finished in gold, silver or rose gold tones, and chain styles come with a 3 cm extender for an easy fit.</p><p>Shop bracelets online in Pakistan, gift-boxed, with free delivery on prepaid orders.</p>',
    seo: { title: 'Bracelets for Women – Tennis, Cuff & Charm Styles', description: 'Shop bracelets online in Pakistan: tennis bracelets, cuff bangles, charm and chain bracelets, nickel-free for daily wear. Free delivery on prepaid orders.' },
  },
  sets: {
    title: 'Sets',
    html: '<p>Matching jewellery sets that take the guesswork out of pairing: a necklace and earrings designed together and presented in a gift box. Choose a light bridal jewellery set for the nikkah or walima, an everyday set for work, or pearls for a thoughtful present.</p><p>All sets are 18k gold-plated stainless steel, nickel-free and covered by our 6-month plating warranty.</p>',
    seo: { title: 'Jewellery Sets – Bridal, Everyday & Pearl Gift Sets', description: 'Matching jewellery sets: bridal, everyday and pearl gift sets in 18k gold-plated steel, gift-boxed and nickel-free. Cash on delivery across Pakistan.' },
  },
  'new-arrivals': {
    title: 'New Arrivals',
    html: '<p>The latest pieces to join the collection, from new hoops and studs to fresh pendants and a classic pearl choker. Browse new jewellery arrivals in 18k gold-plated, silver-tone and rose gold finishes, chosen for everyday wear and easy gifting.</p><p>Every order ships in a gift box, with cash on delivery across Pakistan.</p>',
    seo: { title: 'New Arrivals – New Jewellery Online in Pakistan', description: 'New jewellery arrivals: the latest hoops, studs, pendants and pearl necklaces in gold-plated and silver-tone steel. Cash on delivery across Pakistan.' },
  },
};
const collectionFields = (handle) => {
  const c = COLLECTION_COPY[handle];
  return { title: c.title, description: plain(c.html), descriptionHtml: c.html, seo: { ...c.seo } };
};

let pid = 9000000000000, vid = 50000000000000, n = 0;
const products = [];
const collections = Object.keys(CATS).map((h) => ({ id: `gid://shopify/Collection/${600000 + products.length + h.length}`, handle: h, ...collectionFields(h), image: null, productHandles: [] }));

for (const [kind, titles] of Object.entries(CATS)) {
  for (const [i, title] of titles.entries()) {
    n++;
    const handle = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const tones = kind === 'sets' ? ['gold'] : i % 3 === 0 ? ['gold', 'silver'] : [TONE_ORDER[n % 4]];
    const images = [];
    for (const tone of tones) {
      images.push({ ...(await art(`${handle}-${tone}-1.webp`, kind, tone, false)), altText: altFor(title, tone, false) });
      images.push({ ...(await art(`${handle}-${tone}-2.webp`, kind, tone, true)), altText: altFor(title, tone, true) });
    }
    const soldOut = n % 7 === 0;
    const onSale = n % 4 === 0;
    const price = PRICE[kind] + (i % 3) * 500;
    const sizes = kind === 'rings' ? ['6', '7', '8'] : null;
    const options = [];
    if (tones.length > 1) options.push({ name: 'Color', optionValues: tones.map((t) => ({ name: t[0].toUpperCase() + t.slice(1), swatch: null })) });
    if (sizes) options.push({ name: 'Size', optionValues: sizes.map((s) => ({ name: s, swatch: null })) });
    const combos = options.length ? options.reduce((acc, o) => acc.flatMap((a) => o.optionValues.map((v) => [...a, { name: o.name, value: v.name }])), [[]]) : [[{ name: 'Title', value: 'Default Title' }]];
    const variants = combos.map((sel, j) => {
      const tone = (sel.find((s) => s.name === 'Color')?.value || tones[0]).toLowerCase();
      return {
        id: `gid://shopify/ProductVariant/${vid++}`, title: sel.map((s) => s.value).join(' / '),
        availableForSale: !soldOut && !(sizes && j === combos.length - 1),
        price: { amount: String(price) }, compareAtPrice: onSale ? { amount: String(Math.round(price * 1.4 / 10) * 10) } : null,
        selectedOptions: sel, image: images[tones.indexOf(tone) * 2],
      };
    });
    if (!options.length) options.push({ name: 'Title', optionValues: [{ name: 'Default Title', swatch: null }] });
    products.push({
      id: `gid://shopify/Product/${pid++}`, handle, title, vendor: 'Cluttered', productType: kind.replace(/s$/, ''), tags: [kind, n <= 10 ? 'new' : 'core'],
      description: plain(DESC(title, tones)), descriptionHtml: DESC(title, tones),
      createdAt: new Date(Date.UTC(2026, 10, 30 - n)).toISOString(), availableForSale: variants.some((v) => v.availableForSale),
      seo: { ...COPY[title].seo }, options, featuredImage: images[0], images: { nodes: images }, variants: { nodes: variants },
      collections: { nodes: [{ handle: kind, title: kind }] },
    });
    collections.find((c) => c.handle === kind).productHandles.push(handle);
  }
}
const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12).map((p) => p.handle);
collections.push({ id: 'gid://shopify/Collection/600900', handle: 'new-arrivals', ...collectionFields('new-arrivals'), image: null, productHandles: newest });

for (const [f, w, h, tone, label] of [
  ['hero-1.webp', 2400, 1200, 'gold', 'placeholder hero'], ['hero-mobile-1.webp', 1000, 1400, 'gold', 'placeholder hero'],
  ['editorial-1.webp', 2400, 1000, 'rose', 'placeholder editorial'], ['story-1.webp', 1400, 1600, 'pearl', 'placeholder story'],
  ['about-1.webp', 1200, 1500, 'gold', 'placeholder about'], ['about-2.webp', 1200, 1500, 'rose', 'placeholder about'], ['about-3.webp', 1200, 1500, 'silver', 'placeholder about'],
]) await banner(f, w, h, tone, label);
// Category tiles: packshot style on the tile grey (reference tiles show a product on #F1EFEF).
for (const [i, k] of Object.keys(CATS).entries()) {
  const fg = TONES[TONE_ORDER[i % 4]][1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1250"><rect width="1000" height="1250" fill="#F1EFEF"/><g transform="translate(0 125)">${SHAPES[k](fg)}</g></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(path.join(IMG, `category-${k}.webp`));
}

fs.writeFileSync(path.join(DIR, 'store.json'), JSON.stringify({ snapshotOf: 'placeholder', takenAt: new Date().toISOString(), products, collections, pages: [
  { id: 'gid://shopify/Page/1', handle: 'about', title: 'About', body: '<p>Placeholder about page.</p>', bodySummary: '', seo: { title: null, description: null } },
  { id: 'gid://shopify/Page/2', handle: 'contact', title: 'Contact', body: '', bodySummary: '', seo: { title: null, description: null } },
], blogs: [{ handle: 'news', title: 'News', articles: [] }] }, null, 1));
console.log(`${products.length} products, ${collections.length} collections → ${DIR}`);
