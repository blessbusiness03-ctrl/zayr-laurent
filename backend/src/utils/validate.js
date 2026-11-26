export const PHONE_RE = /^[6-9]\d{9}$/;          // Indian mobile number
const PINCODE_RE = /^[1-9]\d{5}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PAYMENT_METHODS = ['COD'];
export const MAX_QTY_PER_ITEM = 10;

const str = v => (typeof v === 'string' ? v.trim() : '');

export function normalizePhone(v) {
  return str(v).replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
}

export function validateOrderInput(body = {}) {
  const errors = [];
  const c = body.customer || {};

  const customer = {
    name: str(c.name),
    phone: normalizePhone(c.phone),
    email: str(c.email).toLowerCase(),
    address: str(c.address),
    city: str(c.city),
    state: str(c.state),
    pincode: str(c.pincode),
  };

  if (customer.name.length < 2 || customer.name.length > 80) errors.push('Naam sahi likhein');
  if (!PHONE_RE.test(customer.phone)) errors.push('10 digit ka sahi mobile number daalein');
  if (customer.email && !EMAIL_RE.test(customer.email)) errors.push('Email sahi nahi hai');
  if (customer.address.length < 8 || customer.address.length > 300) errors.push('Poora address likhein');
  if (customer.city.length < 2) errors.push('City likhein');
  if (customer.state.length < 2) errors.push('State likhein');
  if (!PINCODE_RE.test(customer.pincode)) errors.push('6 digit ka sahi pincode daalein');

  const paymentMethod = str(body.paymentMethod) || 'COD';
  if (!PAYMENT_METHODS.includes(paymentMethod)) errors.push('Payment method sahi nahi hai');

  // Items: same product do baar aaye to jod do
  const merged = new Map();
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push('Cart khaali hai');
  } else if (body.items.length > 30) {
    errors.push('Ek order mein bahut zyada items hain');
  } else {
    for (const it of body.items) {
      const productId = str(it?.productId);
      const qty = Number(it?.qty);
      if (!productId || !Number.isInteger(qty) || qty < 1) {
        errors.push('Cart mein galat item hai');
        break;
      }
      merged.set(productId, (merged.get(productId) || 0) + qty);
    }
  }
  const items = [...merged].map(([productId, qty]) => ({ productId, qty }));
  if (items.some(i => i.qty > MAX_QTY_PER_ITEM)) errors.push(`Ek product ki zyada se zyada ${MAX_QTY_PER_ITEM} quantity le sakte hain`);

  const notes = str(body.notes).slice(0, 500);

  return { errors, value: { customer, items, paymentMethod, notes } };
}

// ---------- Products / categories (admin) ----------

export const PRODUCT_STATUSES = ['active', 'draft'];
export const MAX_DESC_WORDS = 5000;
const MAX_DESC_CHARS = 40000; // 5000 shabd ke liye kaafi; bahut badi request se bachav
export const countWords = s => (String(s || '').match(/\S+/g) || []).length;
export const MAX_IMAGES = 8;
const IMAGE_RE = /^https:\/\/[^\s"'<>]+$/; // Cloudinary ya koi bhi https photo link

const toInt = v => (v === '' || v === null || v === undefined ? NaN : Number(v));

function cleanImages(list, errors, max = MAX_IMAGES) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) { errors.push('Images ki list galat hai'); return []; }
  const imgs = [...new Set(list.map(str).filter(Boolean))];
  if (imgs.length > max) errors.push(`Zyada se zyada ${max} photos laga sakte hain`);
  if (imgs.some(u => !IMAGE_RE.test(u))) errors.push('Photo ka link sahi nahi hai (https:// se shuru hona chahiye)');
  return imgs.slice(0, max);
}

// ---------- Jewellery details (artificial ke liye) ----------
export const JEWELLERY_TYPES = ['artificial', 'fine'];
const DETAIL_TEXT = { baseMetal: 60, plating: 60, size: 80, closure: 60, setIncludes: 160, warranty: 100, care: 1500 };
const DETAIL_LIST = { stones: 12, colours: 12, occasions: 8 };
const DETAIL_FLAGS = ['antiTarnish', 'nickelFree', 'hypoallergenic', 'adjustable', 'waterResistant'];

// Sirf jaani-pehchaani keys rakho, lambai seemit karo — baaki sab hata do
function cleanDetails(d, errors) {
  if (d === undefined || d === null) return {};
  if (typeof d !== 'object' || Array.isArray(d)) { errors.push('Jewellery details galat format mein hain'); return {}; }
  const out = {};
  for (const [k, max] of Object.entries(DETAIL_TEXT)) {
    const v = str(d[k]);
    if (!v) continue;
    if (v.length > max) errors.push(`Ek detail (${k}) bahut lambi hai — ${max} akshar tak rakhein`);
    out[k] = v.slice(0, max);
  }
  for (const [k, max] of Object.entries(DETAIL_LIST)) {
    if (!Array.isArray(d[k])) continue;
    const list = [...new Set(d[k].map(str).filter(Boolean).map(s => s.slice(0, 40)))].slice(0, max);
    if (list.length) out[k] = list;
  }
  for (const k of DETAIL_FLAGS) if (d[k] === true) out[k] = true;
  return out;
}

// Pura product (create / full edit)
export function validateProduct(body = {}) {
  const errors = [];
  const v = {
    name: str(body.name),
    slug: str(body.slug),
    sku: str(body.sku).toUpperCase(),
    category: str(body.category),
    material: str(body.material),
    purity: str(body.purity),
    weight: str(body.weight),
    tag: str(body.tag),
    description: str(body.description),
    price: toInt(body.price),
    mrp: body.mrp === '' || body.mrp === null || body.mrp === undefined || Number(body.mrp) === 0 ? null : toInt(body.mrp),
    stock: toInt(body.stock),
    featured: Boolean(body.featured),
    status: str(body.status) || 'active',
    images: cleanImages(body.images, errors),
    jewelleryType: JEWELLERY_TYPES.includes(str(body.jewelleryType)) ? str(body.jewelleryType) : 'fine',
    details: cleanDetails(body.details, errors),
  };

  if (v.name.length < 2 || v.name.length > 120) errors.push('Product ka naam 2 se 120 akshar ka hona chahiye');
  if (!v.category) errors.push('Category chunein');
  if (v.sku.length > 40) errors.push('SKU 40 akshar se chhota rakhein');
  for (const [k, label] of [['material', 'Material'], ['purity', 'Purity'], ['weight', 'Weight']]) {
    if (v[k].length > 80) errors.push(`${label} 80 akshar se chhota rakhein`);
  }
  if (v.tag.length > 30) errors.push('Tag 30 akshar se chhota rakhein');
  if (countWords(v.description) > MAX_DESC_WORDS) errors.push(`Description ${MAX_DESC_WORDS} shabd se chhoti rakhein`);
  else if (v.description.length > MAX_DESC_CHARS) errors.push('Description bahut lambi hai');
  if (!Number.isInteger(v.price) || v.price < 1 || v.price > 100000000) errors.push('Price sahi number (₹1 ya zyada) hona chahiye');
  if (v.mrp !== null && (!Number.isInteger(v.mrp) || v.mrp <= v.price)) errors.push('MRP price se zyada honi chahiye (ya khaali chhod dein)');
  if (!Number.isInteger(v.stock) || v.stock < 0 || v.stock > 100000) errors.push('Stock 0 ya usse zyada ka poora number hona chahiye');
  if (!PRODUCT_STATUSES.includes(v.status)) errors.push('Status galat hai');
  if (v.status === 'active' && v.images.length === 0) errors.push('Live karne ke liye kam se kam ek photo lagayein (ya Draft mein save karein)');

  return { errors, value: v };
}

// Jaldi wale badlaav (list page se): price, stock, status, featured
export function validateProductPatch(body = {}, current) {
  const errors = [];
  const v = {};
  if (body.price !== undefined) {
    v.price = toInt(body.price);
    if (!Number.isInteger(v.price) || v.price < 1) errors.push('Price sahi number hona chahiye');
    else if (current.mrp && current.mrp <= v.price) v.mrp = null; // MRP ab price se kam ho gayi to hata do
  }
  if (body.stock !== undefined) {
    v.stock = toInt(body.stock);
    if (!Number.isInteger(v.stock) || v.stock < 0) errors.push('Stock 0 ya usse zyada hona chahiye');
  }
  if (body.status !== undefined) {
    v.status = str(body.status);
    if (!PRODUCT_STATUSES.includes(v.status)) errors.push('Status galat hai');
    if (v.status === 'active' && !current.images?.length) errors.push('Bina photo ke product live nahi ho sakta');
  }
  if (body.featured !== undefined) v.featured = Boolean(body.featured);
  if (Object.keys(v).length === 0) errors.push('Kuch badla hi nahi');
  return { errors, value: v };
}

export function validateCategory(body = {}) {
  const errors = [];
  const imgs = cleanImages(body.image ? [body.image] : [], errors, 1);
  const v = {
    name: str(body.name),
    image: imgs[0] || '',
    sortOrder: Number.isInteger(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
  };
  if (v.name.length < 2 || v.name.length > 40) errors.push('Category ka naam 2 se 40 akshar ka rakhein');
  return { errors, value: v };
}

export function validateEnquiry(body = {}) {
  const errors = [];
  const value = {
    name: str(body.name),
    phone: normalizePhone(body.phone),
    interest: str(body.interest).slice(0, 60),
    message: str(body.message).slice(0, 1000),
  };
  if (value.name.length < 2) errors.push('Naam likhein');
  if (!PHONE_RE.test(value.phone)) errors.push('10 digit ka sahi mobile number daalein');
  return { errors, value };
}
