// ─────────────────────────────────────────────────────────────
// Cocoa Studio by Esha · product catalogue
// Edit names, copy and prices here. Prices are PLACEHOLDERS.
// To show a real photo instead of the 3D render, set `photo`
// to an image path inside /public (e.g. 'photos/dark-bar.jpg').
// ─────────────────────────────────────────────────────────────
export const CURRENCY = 'PKR';
export const WHATSAPP_NUMBER = ''; // e.g. '923001234567' (international format, no +). Empty = share sheet.
export const CONTACT_EMAIL = '';   // e.g. 'hello@yourdomain.pk'
export const INSTAGRAM_URL = '';   // e.g. 'https://instagram.com/yourhandle'

export const CATEGORIES = [
  { id: 'all', label: 'All fifteen' },
  { id: 'bars', label: 'Bars' },
  { id: 'confections', label: 'Confections' },
  { id: 'dipped', label: 'Dipped & clustered' },
  { id: 'baked', label: 'Baked' },
];

export const PRODUCTS = [
  { slug: 'classic-milk-bar', name: 'Classic Milk Chocolate Bar', cat: 'bars', model: 'milkBar',
    desc: 'Creamy, slow-melting milk chocolate with a caramel warmth and a clean snap. The everyday luxury.',
    notes: ['Caramel', 'Fresh cream', 'Vanilla'], price: 1250, unit: '100 g bar', photo: '' },
  { slug: 'dark-bar', name: 'Dark Chocolate Bar', cat: 'bars', model: 'darkBar',
    desc: 'Deep, glossy and bittersweet, for people who like their chocolate serious.',
    notes: ['Roasted cocoa', 'Dark cherry', 'Espresso'], price: 1350, unit: '100 g bar', photo: '' },
  { slug: 'dubai-bar', name: 'Dubai Chocolate Bar', sub: 'Pistachio & Kunafa', cat: 'bars', model: 'dubaiBar',
    desc: 'A thick milk chocolate shell filled with pistachio cream and crisp golden kunafa. Break it and listen.',
    notes: ['Pistachio cream', 'Toasted kunafa', 'Brown butter'], price: 2450, unit: '180 g bar', photo: '' },
  { slug: 'hazelnut-crunch-bar', name: 'Hazelnut Crunch Chocolate Bar', cat: 'bars', model: 'hazelnutBar',
    desc: 'Whole roasted hazelnuts and praline crunch set in smooth milk chocolate.',
    notes: ['Roasted hazelnut', 'Praline', 'Toffee'], price: 1550, unit: '120 g bar', photo: '' },
  { slug: 'truffles', name: 'Chocolate Truffles', cat: 'confections', model: 'truffles',
    desc: 'Hand-rolled ganache truffles, finished in cocoa, chopped nuts and a touch of gold.',
    notes: ['Silky ganache', 'Cocoa dust', 'Gold leaf'], price: 2900, unit: 'box of 9', photo: '' },
  { slug: 'nut-clusters', name: 'Chocolate Nut Clusters', cat: 'dipped', model: 'clusters',
    desc: 'Toasted almonds and hazelnuts bound in chocolate, with a pinch of sea salt on top.',
    notes: ['Toasted nuts', 'Sea salt', 'Cocoa'], price: 1950, unit: 'box of 12', photo: '' },
  { slug: 'chocolate-strawberries', name: 'Chocolate-Covered Strawberries', cat: 'dipped', model: 'strawberries',
    desc: 'Fresh strawberries dipped in dark chocolate and striped in white. Made to order, best the same day.',
    notes: ['Ripe berry', 'Dark chocolate', 'Vanilla white'], price: 2200, unit: 'box of 6', photo: '' },
  { slug: 'stuffed-dates', name: 'Chocolate-Coated Stuffed Dates', cat: 'dipped', model: 'dates',
    desc: 'Soft dates stuffed with nuts, coated in chocolate and topped with pistachio. Made for Ramadan and Eid tables.',
    notes: ['Caramel date', 'Almond', 'Pistachio'], price: 2600, unit: 'box of 12', photo: '' },
  { slug: 'fudgy-brownies', name: 'Fudgy Chocolate Brownies', cat: 'baked', model: 'brownies',
    desc: 'Dense, fudgy squares with a crackled top and chocolate chunks all the way through.',
    notes: ['Dark fudge', 'Crackle top', 'Brown sugar'], price: 1800, unit: 'box of 6', photo: '' },
  { slug: 'stuffed-cookies', name: 'Stuffed Chocolate Cookies', cat: 'baked', model: 'cookies',
    desc: 'Thick bakery cookies hiding a molten chocolate centre. Warm for ten seconds before eating.',
    notes: ['Brown butter', 'Molten centre', 'Sea salt'], price: 1600, unit: 'box of 4', photo: '' },
  { slug: 'chocolate-fudge', name: 'Chocolate Fudge', cat: 'confections', model: 'fudge',
    desc: 'Slow-cooked chocolate fudge, cut into soft squares and finished with flaky salt.',
    notes: ['Cocoa butter', 'Caramel', 'Flaky salt'], price: 1400, unit: '250 g', photo: '' },
  { slug: 'bonbons', name: 'Assorted Chocolate Bonbons', cat: 'confections', model: 'bonbons',
    desc: 'Hand-painted shells with ganache, caramel and fruit centres. A small gallery in a box.',
    notes: ['Painted shells', 'Fruit ganache', 'Salted caramel'], price: 3400, unit: 'box of 12', photo: '' },
  { slug: 'pralines', name: 'Chocolate Pralines', cat: 'confections', model: 'pralines',
    desc: 'Smooth hazelnut praline piped into swirled chocolate shells and finished by hand.',
    notes: ['Hazelnut praline', 'Milk chocolate', 'Nougatine'], price: 2700, unit: 'box of 9', photo: '' },
  { slug: 'chocolate-pretzels', name: 'Chocolate-Covered Pretzels', cat: 'dipped', model: 'pretzels',
    desc: 'Salty, crunchy pretzels coated in chocolate and drizzled in white. Sweet meets salty.',
    notes: ['Toasted pretzel', 'Dark chocolate', 'Sea salt'], price: 1300, unit: '150 g pack', photo: '' },
  { slug: 'chocolate-bark', name: 'Chocolate Bark', sub: 'Nuts & Dried Fruits', cat: 'dipped', model: 'bark',
    desc: 'Thin sheets of chocolate scattered with pistachio, almond, cranberry and rose, snapped by hand.',
    notes: ['Pistachio', 'Cranberry', 'Rose'], price: 1700, unit: '200 g', photo: '' },
];

export const formatPrice = (n) => `${CURRENCY} ${n.toLocaleString('en-US')}`;
