// Jewellery ke type aur artificial jewellery ke options — admin form aur product page dono yahi use karte hain.
// Naya option jodna ho to bas yahan list mein jod dein.

export const JEWELLERY_TYPES = [
  {
    id: 'artificial',
    icon: '✨',
    label: 'Fashion Jewellery',
    hint: 'Brass, alloy, plated, crystal, American diamond, kundan, beads…',
    customerLabel: 'Fashion Jewellery',
  },
  {
    id: 'fine',
    icon: '💎',
    label: 'Fine Jewellery (Gold / Silver / Diamond)',
    hint: 'Genuine gold, silver or diamond — hallmarked / certified',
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
  { id: 'antiTarnish', label: 'Anti-tarnish', hint: 'Resists darkening over time' },
  { id: 'nickelFree', label: 'Nickel-free', hint: 'Lower risk of skin allergies' },
  { id: 'hypoallergenic', label: 'Skin-friendly', hint: 'Suitable for sensitive skin' },
  { id: 'adjustable', label: 'Adjustable', hint: 'Size can be adjusted for a perfect fit' },
  { id: 'waterResistant', label: 'Water-resistant', hint: 'Withstands occasional contact with water' },
];

export const DEFAULT_CARE = `- Keep away from water, perfume, deodorant and hair spray
- Apply makeup and perfume first; put on your jewellery last
- Remove before bathing, swimming or exercising
- After wearing, wipe gently with a soft cloth and store separately in a zip pouch or box`;

export const typeInfo = id => JEWELLERY_TYPES.find(t => t.id === id) || JEWELLERY_TYPES[1];

// Artificial product ka chhota "material" label (card, cart, admin list mein dikhta hai):
//   Gold Plated + Brass          → "Gold Plated Brass"
//   No plating + Elastic thread  → "Elastic thread"
//   kuch nahi, stone = Crystal   → "Crystal"
//   bilkul kuch nahi bhara       → "Fashion Jewellery"
export function artificialMaterial(d = {}) {
  const plating = d.plating && !isNoPlating(d.plating) ? d.plating.trim() : '';
  const base = d.baseMetal && !isNoMetal(d.baseMetal) ? d.baseMetal.trim() : '';
  return [plating, base].filter(Boolean).join(' ') || d.stones?.[0] || 'Fashion Jewellery';
}
