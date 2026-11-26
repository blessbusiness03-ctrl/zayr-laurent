// Shuruaati products. Pehli baar server chalne par ye data/db.json mein copy ho jaate hain.
// Baad mein badlaav ke liye: db.json edit karein ya `npm run reset-db` chalayein.

const IMG = id => `https://images.unsplash.com/${id}?w=800&q=80`;

export const seedCategories = [
  { id: 'necklace', name: 'Necklaces', image: IMG('photo-1599643478518-a784e5dc4c8f') },
  { id: 'ring', name: 'Rings', image: IMG('photo-1605100804763-247f67b3557e') },
  { id: 'earring', name: 'Earrings', image: IMG('photo-1535632066927-ab7c9ab60908') },
  { id: 'bangle', name: 'Bangles', image: IMG('photo-1602751584552-8ba73aad10e1') },
  { id: 'bracelets', name: 'Bracelets', image: '' },
  { id: 'bralette-body-chains', name: 'Bralette & Body Chains', image: '' },
];

export const seedProducts = [
  {
    id: 'p1', slug: 'rani-haar-necklace', name: 'Rani Haar Necklace', category: 'necklace',
    material: '22K Gold', purity: '916 BIS Hallmark', weight: '48.5 g',
    price: 185000, mrp: 210000, stock: 5, tag: 'Bridal',
    image: IMG('photo-1599643478518-a784e5dc4c8f'),
    description: 'A regal long rani haar created for the bride, finished with intricate hand-engraved detailing.',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'p2', slug: 'solitaire-diamond-ring', name: 'Solitaire Diamond Ring', category: 'ring',
    material: '18K White Gold', purity: 'IGI Certified 0.5 ct', weight: '3.2 g',
    price: 92000, mrp: null, stock: 8, tag: 'Bestseller',
    image: IMG('photo-1605100804763-247f67b3557e'),
    description: 'A brilliant solitaire held in a classic six-prong setting — the quintessential engagement ring.',
    createdAt: '2026-02-02T00:00:00.000Z',
  },
  {
    id: 'p3', slug: 'kundan-jhumka', name: 'Kundan Jhumka', category: 'earring',
    material: '22K Gold & Kundan', purity: '916 BIS Hallmark', weight: '14.8 g',
    price: 48500, mrp: 54000, stock: 12, tag: 'New',
    image: IMG('photo-1535632066927-ab7c9ab60908'),
    description: 'Heritage kundan jhumkas, finished with delicate cascading pearl drops.',
    createdAt: '2026-03-15T00:00:00.000Z',
  },
  {
    id: 'p4', slug: 'classic-gold-kada', name: 'Classic Gold Kada', category: 'bangle',
    material: '22K Gold', purity: '916 BIS Hallmark', weight: '22.0 g',
    price: 76000, mrp: null, stock: 6, tag: '',
    image: IMG('photo-1602751584552-8ba73aad10e1'),
    description: 'A sturdy, lustrous gold kada designed to be worn every day.',
    createdAt: '2026-01-25T00:00:00.000Z',
  },
  {
    id: 'p5', slug: 'pearl-layered-mala', name: 'Pearl Layered Mala', category: 'necklace',
    material: 'Gold & South Sea Pearl', purity: '916 BIS Hallmark', weight: '28.4 g',
    price: 64000, mrp: 72000, stock: 7, tag: 'Trending',
    image: IMG('photo-1611591437281-460bfbe1220a'),
    description: 'A three-strand pearl mala, accented with polished gold beads.',
    createdAt: '2026-04-01T00:00:00.000Z',
  },
  {
    id: 'p6', slug: 'eternity-band', name: 'Eternity Band', category: 'ring',
    material: '18K Rose Gold', purity: 'IGI Certified 0.8 ct total', weight: '2.9 g',
    price: 58000, mrp: null, stock: 10, tag: '',
    image: IMG('photo-1515562141207-7a88fb7ce338'),
    description: 'A slender band encircled with diamonds — a timeless anniversary gift.',
    createdAt: '2026-02-20T00:00:00.000Z',
  },
  {
    id: 'p7', slug: 'diamond-drop-earrings', name: 'Diamond Drop Earrings', category: 'earring',
    material: '18K Gold', purity: 'IGI Certified 1.1 ct total', weight: '5.6 g',
    price: 71000, mrp: 79000, stock: 4, tag: 'Bestseller',
    image: IMG('photo-1573408301185-9146fe634ad0'),
    description: 'Light, elegant drop earrings that move effortlessly from the office to the evening.',
    createdAt: '2026-05-05T00:00:00.000Z',
  },
  {
    id: 'p8', slug: 'antique-bangle-set', name: 'Antique Bangle Set', category: 'bangle',
    material: '22K Antique Gold', purity: '916 BIS Hallmark', weight: '64.0 g',
    price: 132000, mrp: null, stock: 3, tag: 'Bridal',
    image: IMG('photo-1588444837495-c6cfeb53f32d'),
    description: 'A set of four antique-finish bangles featuring classic temple motifs.',
    createdAt: '2026-03-28T00:00:00.000Z',
  },
];
