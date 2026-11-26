// Jewellery ke type aur artificial jewellery ke options — admin form aur product page dono yahi use karte hain.
// Naya option jodna ho to bas yahan list mein jod dein.

export const JEWELLERY_TYPES = [
  {
    id: 'artificial',
    icon: '✨',
    label: 'Artificial / Fashion',
    hint: 'Brass, alloy, plated, crystal, American diamond, kundan, beads…',
    customerLabel: 'Artificial / Fashion Jewellery',
  },
  {
    id: 'fine',
    icon: '💎',
    label: 'Fine (Sona / Chaandi / Heera)',
    hint: 'Asli gold, silver ya diamond — hallmark / certificate wali',
    customerLabel: 'Fine Jewellery',
  },
];

export const NO_PLATING = 'No plating (natural finish)';
export const NO_METAL = 'No metal (thread / elastic)';

// "Base material" — har cheez metal ki nahi hoti (crystal/beads bracelet elastic par bhi hota hai)
export const BASE_METALS = [
  'Brass', 'Copper', 'Alloy', 'Stainless Steel', 'German Silver', '925 Sterling Silver',
  'Elastic thread', 'Silk / cotton thread', 'Resin', 'Acrylic', 'Glass', 'Wood', 'Fabric', NO_METAL,
];
export const PLATINGS = [NO_PLATING, 'Gold Plated', 'Rose Gold Plated', 'Silver Plated', 'Rhodium Plated', 'Oxidised', 'Antique Gold', 'Matte Gold', 'Two-tone'];

export const isNoPlating = v => /^no plating/i.test(String(v || '').trim());
const isNoMetal = v => /^no metal/i.test(String(v || '').trim());
export const STONES = ['Crystal', 'Austrian Crystal', 'American Diamond (CZ)', 'Kundan', 'Polki', 'Pearl', 'Beads', 'Meenakari', 'Glass Stones', 'Enamel'];
export const COLOURS = ['Gold', 'Silver', 'Rose Gold', 'White', 'Red', 'Green', 'Blue', 'Pink', 'Black', 'Multicolour'];
export const CLOSURES = ['Lobster clasp', 'Hook', 'Screw back', 'Push back', 'Elastic (stretchable)', 'Adjustable knot', 'Toggle', 'Magnetic', 'Slip-on'];
export const SIZES = ['Free size', 'Adjustable', 'Adjustable, 6–8 inch', 'Bangle size 2.4', 'Bangle size 2.6', 'Bangle size 2.8', 'Necklace 16 inch', 'Necklace 18 inch', 'Earring 2 inch'];
export const OCCASIONS = ['Daily wear', 'Office', 'Party', 'Wedding', 'Festive', 'Gifting'];

// Badges — customer ko product page par ✓ ke saath dikhte hain
export const FLAGS = [
  { id: 'antiTarnish', label: 'Anti-tarnish', hint: 'Jaldi kaala nahi padta' },
  { id: 'nickelFree', label: 'Nickel-free', hint: 'Skin par allergy ka khatra kam' },
  { id: 'hypoallergenic', label: 'Skin-friendly', hint: 'Sensitive skin ke liye bhi' },
  { id: 'adjustable', label: 'Adjustable size', hint: 'Size chhota-bada ho jaata hai' },
  { id: 'waterResistant', label: 'Water-resistant', hint: 'Paani lagne se jaldi kharab nahi' },
];

export const DEFAULT_CARE = `- Paani, perfume, deodorant aur hair spray se door rakhein
- Pehle makeup aur perfume lagayein, jewellery sabse aakhir mein pehnein
- Nahaate, swimming ya exercise karte waqt utaar dein
- Utaarne ke baad soft kapde se pochh kar zip pouch ya box mein alag rakhein`;

export const typeInfo = id => JEWELLERY_TYPES.find(t => t.id === id) || JEWELLERY_TYPES[1];

// Artificial product ka chhota "material" label (card, cart, admin list mein dikhta hai):
//   Gold Plated + Brass          → "Gold Plated Brass"
//   No plating + Elastic thread  → "Elastic thread"
//   kuch nahi, stone = Crystal   → "Crystal"
//   bilkul kuch nahi bhara       → "Artificial Jewellery"
export function artificialMaterial(d = {}) {
  const plating = d.plating && !isNoPlating(d.plating) ? d.plating.trim() : '';
  const base = d.baseMetal && !isNoMetal(d.baseMetal) ? d.baseMetal.trim() : '';
  return [plating, base].filter(Boolean).join(' ') || d.stones?.[0] || 'Artificial Jewellery';
}
