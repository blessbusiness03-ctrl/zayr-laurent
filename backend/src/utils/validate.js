import { cleanHero } from './hero.js';
export const PHONE_RE = /^[6-9]\d{9}$/;          // Indian mobile number
const PINCODE_RE = /^[1-9]\d{5}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PAYMENT_METHODS = ['RAZORPAY', 'UPI_MANUAL'];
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

  if (customer.name.length < 2 || customer.name.length > 80) errors.push('Please enter your full name.');
  if (!PHONE_RE.test(customer.phone)) errors.push('Please enter a valid 10-digit mobile number.');
  if (customer.email && !EMAIL_RE.test(customer.email)) errors.push('Please enter a valid email address.');
  if (customer.address.length < 8 || customer.address.length > 300) errors.push('Please enter your complete address.');
  if (customer.city.length < 2) errors.push('Please enter your city.');
  if (customer.state.length < 2) errors.push('Please select your state.');
  if (!PINCODE_RE.test(customer.pincode)) errors.push('Please enter a valid 6-digit PIN code.');

  const paymentMethod = str(body.paymentMethod);
  if (!PAYMENT_METHODS.includes(paymentMethod)) errors.push('Only prepaid payments are accepted. Cash on Delivery is not available.');

  // Items: same product do baar aaye to jod do
  const merged = new Map();
  if (!Array.isArray(body.items) || body.items.length === 0) {
    errors.push('Your cart is empty.');
  } else if (body.items.length > 30) {
    errors.push('Too many items in a single order.');
  } else {
    for (const it of body.items) {
      const productId = str(it?.productId);
      const qty = Number(it?.qty);
      if (!productId || !Number.isInteger(qty) || qty < 1) {
        errors.push('Your cart contains an invalid item.');
        break;
      }
      merged.set(productId, (merged.get(productId) || 0) + qty);
    }
  }
  const items = [...merged].map(([productId, qty]) => ({ productId, qty }));
  if (items.some(i => i.qty > MAX_QTY_PER_ITEM)) errors.push(`A maximum of ${MAX_QTY_PER_ITEM} pieces per product is allowed.`);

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
  if (!Array.isArray(list)) { errors.push('The image list is invalid.'); return []; }
  const imgs = [...new Set(list.map(str).filter(Boolean))];
  if (imgs.length > max) errors.push(`Up to ${max} photos are allowed.`);
  if (imgs.some(u => !IMAGE_RE.test(u) && !/^\/api\/media\/[a-f0-9-]+$/.test(u))) errors.push('Photo links must start with https://');
  return imgs.slice(0, max);
}

// ---------- Jewellery details (artificial ke liye) ----------
export const JEWELLERY_TYPES = ['artificial', 'fine'];
const DETAIL_TEXT = { imageAlt:160, brand:80, collection:100, adjustableRange:80, shortDescription:300, tags:240, keywords:240, shipping:300, returns:300, googleCategory:120, baseMetal: 60, plating: 60, size: 80, family: 80, dimensions: 120, video: 500, closure: 60, setIncludes: 160, warranty: 100, care: 1500 };
const DETAIL_LIST = { stones: 12, colours: 12, occasions: 8 };
const DETAIL_FLAGS = ['antiTarnish', 'nickelFree', 'hypoallergenic', 'adjustable', 'waterResistant'];

// Sirf jaani-pehchaani keys rakho, lambai seemit karo — baaki sab hata do
function cleanDetails(d, errors) {
  if (d === undefined || d === null) return {};
  if (typeof d !== 'object' || Array.isArray(d)) { errors.push('Jewellery details are in an invalid format.'); return {}; }
  const out = {};
  for(const key of ['verifiedFacts','verifiedMrp','verifiedBrand','feedEligible','gift','customisable'])if(d[key]===true)out[key]=true;
  if(Array.isArray(d.alts))out.alts=d.alts.slice(0,8).map(x=>str(x).slice(0,160));
  if (d.hero) out.hero = cleanHero(d.hero, errors);
  for (const [k, max] of Object.entries(DETAIL_TEXT)) {
    const v = str(d[k]);
    if (!v) continue;
    if (v.length > max) errors.push(`A detail (${k}) is too long — keep it under ${max} characters.`);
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
    seoTitle: str(body.seoTitle),
    seoDescription: str(body.seoDescription).replace(/\s+/g, ' '),
  };
  if (v.seoTitle.length > 70) errors.push('SEO title must be 70 characters or fewer.');
  if (v.seoDescription.length > 180) errors.push('SEO description must be 180 characters or fewer.');

  if (v.name.length < 2 || v.name.length > 120) errors.push('Product name must be 2–120 characters.');
  if (!v.category) errors.push('Please choose a category.');
  if (v.sku.length > 40) errors.push('SKU must be 40 characters or fewer.');
  for (const [k, label] of [['material', 'Material'], ['purity', 'Purity'], ['weight', 'Weight']]) {
    if (v[k].length > 80) errors.push(`${label} must be 80 characters or fewer.`);
  }
  if (v.tag.length > 30) errors.push('Tag must be 30 characters or fewer.');
  if (countWords(v.description) > MAX_DESC_WORDS) errors.push(`Description must be ${MAX_DESC_WORDS} words or fewer.`);
  else if (v.description.length > MAX_DESC_CHARS) errors.push('Description is too long.');
  if (!Number.isInteger(v.price) || v.price < 1 || v.price > 100000000) errors.push('Price must be a whole number of at least ₹1.');
  if (v.mrp !== null && (!Number.isInteger(v.mrp) || v.mrp <= v.price)) errors.push('MRP must be higher than the price (or leave it blank).');
  if (!Number.isInteger(v.stock) || v.stock < 0 || v.stock > 100000) errors.push('Stock must be a whole number, 0 or more.');
  if (!PRODUCT_STATUSES.includes(v.status)) errors.push('Invalid status.');
  if (v.status === 'active' && v.images.length === 0) errors.push('Add at least one photo to publish (or save as draft).');

  return { errors, value: v };
}

// Jaldi wale badlaav (list page se): price, stock, status, featured
export function validateProductPatch(body = {}, current) {
  const errors = [];
  const v = {};
  if (body.price !== undefined) {
    v.price = toInt(body.price);
    if (!Number.isInteger(v.price) || v.price < 1) errors.push('Price must be a whole number of at least ₹1.');
    else if (current.mrp && current.mrp <= v.price) v.mrp = null; // MRP ab price se kam ho gayi to hata do
  }
  if (body.stock !== undefined) {
    v.stock = toInt(body.stock);
    if (!Number.isInteger(v.stock) || v.stock < 0) errors.push('Stock must be 0 or more.');
  }
  if (body.status !== undefined) {
    v.status = str(body.status);
    if (!PRODUCT_STATUSES.includes(v.status)) errors.push('Invalid status.');
    if (v.status === 'active' && !current.images?.length) errors.push('A product needs at least one photo to go live.');
  }
  if (body.featured !== undefined) v.featured = Boolean(body.featured);
  if (Object.keys(v).length === 0) errors.push('Nothing to update.');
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
  if (v.name.length < 2 || v.name.length > 40) errors.push('Category name must be 2–40 characters.');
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
  if (value.name.length < 2) errors.push('Please enter your name.');
  if (!PHONE_RE.test(value.phone)) errors.push('Please enter a valid 10-digit mobile number.');
  return { errors, value };
}
