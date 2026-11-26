import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb, persist, withCover } from '../db.js';
import { validateProduct, validateProductPatch } from '../utils/validate.js';
import { slugify, uniqueSlug } from '../utils/slug.js';

const router = Router();

const newProductId = () => `p-${crypto.randomBytes(5).toString('hex')}`;
const findProduct = id => getDb().products.find(p => p.id === id);

// Validation ke baad: category check, SKU duplicate check, unique slug
function prepare(value, existingId) {
  const db = getDb();
  if (!db.categories.some(c => c.id === value.category)) {
    return { error: 'Ye category maujood nahi hai', status: 400 };
  }
  if (value.sku && db.products.some(p => p.id !== existingId && p.sku === value.sku)) {
    return { error: `SKU "${value.sku}" pehle se kisi aur product par hai`, status: 409 };
  }
  const taken = new Set(db.products.filter(p => p.id !== existingId).map(p => p.slug));
  const slug = uniqueSlug(slugify(value.slug || value.name), taken);
  return { data: { ...value, slug } };
}

// GET /api/admin/products?q=&category=&status=&sort=
router.get('/', (req, res) => {
  const { q, category, status, sort } = req.query;
  let list = [...getDb().products];

  if (category && category !== 'all') list = list.filter(p => p.category === category);
  if (status && status !== 'all') {
    if (status === 'low') list = list.filter(p => p.stock <= 2);
    else list = list.filter(p => p.status === status);
  }
  if (q) {
    const term = String(q).toLowerCase();
    list = list.filter(p => [p.name, p.sku, p.material, p.slug].some(f => f?.toLowerCase().includes(term)));
  }

  const sorters = {
    'name': (a, b) => a.name.localeCompare(b.name),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'stock-asc': (a, b) => a.stock - b.stock,
    'updated': (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''),
  };
  list.sort(sorters[sort] || sorters.updated);
  res.json(list);
});

// GET /api/admin/products/:id
router.get('/:id', (req, res) => {
  const p = findProduct(req.params.id);
  if (!p) return res.status(404).json({ error: 'Product nahi mila' });
  res.json(p);
});

// POST /api/admin/products — naya product
router.post('/', async (req, res, next) => {
  try {
    const { errors, value } = validateProduct(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    const prep = prepare(value);
    if (prep.error) return res.status(prep.status).json({ error: prep.error });

    const now = new Date().toISOString();
    const product = withCover({ id: newProductId(), ...prep.data, createdAt: now, updatedAt: now });
    getDb().products.push(product);
    await persist();
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/products/:id — poora product update
router.put('/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const idx = db.products.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Product nahi mila' });

    const { errors, value } = validateProduct(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    const prep = prepare(value, req.params.id);
    if (prep.error) return res.status(prep.status).json({ error: prep.error });

    const current = db.products[idx];
    db.products[idx] = withCover({
      ...current,
      ...prep.data,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    });
    await persist();
    res.json(db.products[idx]);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/products/:id — list page se jaldi badlaav
router.patch('/:id', async (req, res, next) => {
  try {
    const p = findProduct(req.params.id);
    if (!p) return res.status(404).json({ error: 'Product nahi mila' });

    const { errors, value } = validateProductPatch(req.body, p);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    Object.assign(p, value, { updatedAt: new Date().toISOString() });
    await persist();
    res.json(p);
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/products/:id/duplicate — copy banakar Draft mein rakhta hai
router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const db = getDb();
    const src = findProduct(req.params.id);
    if (!src) return res.status(404).json({ error: 'Product nahi mila' });

    const taken = new Set(db.products.map(p => p.slug));
    const now = new Date().toISOString();
    const copy = withCover({
      ...src,
      id: newProductId(),
      name: `${src.name} (Copy)`,
      slug: uniqueSlug(`${src.slug}-copy`, taken),
      sku: '',
      status: 'draft',
      featured: false,
      createdAt: now,
      updatedAt: now,
    });
    db.products.push(copy);
    await persist();
    res.status(201).json(copy);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/products/:id
// Purane orders par asar nahi padta — order mein product ki copy (naam, price, photo) save hoti hai.
router.delete('/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const idx = db.products.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Product nahi mila' });
    const [removed] = db.products.splice(idx, 1);
    await persist();
    res.json({ ok: true, id: removed.id });
  } catch (err) {
    next(err);
  }
});

export default router;
