import { Router } from 'express';
import { query } from '../db.js';
import { productFromRow, likeTerm } from '../models.js';
import { validateProduct, validateProductPatch } from '../utils/validate.js';
import { slugify, uniqueSlug } from '../utils/slug.js';
import { newProductId } from '../utils/ids.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

async function getProduct(id) {
  const { rows } = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Product not found.');
  return productFromRow(rows[0]);
}

// Validation ke baad: category check aur unique slug
async function prepare(value, existingId = null) {
  const cat = await query('SELECT 1 FROM categories WHERE id = $1', [value.category]);
  if (!cat.rowCount) throw new HttpError(400, 'This category does not exist.');

  const base = slugify(value.slug || value.name);
  const { rows } = await query(
    "SELECT slug FROM products WHERE (slug = $1 OR slug LIKE $2) AND id IS DISTINCT FROM $3",
    [base, `${base}-%`, existingId]
  );
  return { ...value, slug: uniqueSlug(base, new Set(rows.map(r => r.slug))) };
}

const COLS = ['slug', 'sku', 'name', 'category', 'material', 'purity', 'weight', 'tag', 'description',
  'price', 'mrp', 'stock', 'images', 'featured', 'status', 'jewellery_type', 'details',
  'seo_title', 'seo_description'];
// column name → product object key (where they differ)
const KEY = { jewellery_type: 'jewelleryType', seo_title: 'seoTitle', seo_description: 'seoDescription' };
const colValues = v => COLS.map(c => {
  if (c === 'images') return JSON.stringify(v.images || []);
  if (c === 'details') return JSON.stringify(v.details || {});
  return v[KEY[c] || c];
});

// GET /api/admin/products?q=&category=&status=&sort=
router.get('/', ah(async (req, res) => {
  const { q, category, status, sort } = req.query;
  const where = [];
  const params = [];
  const add = v => { params.push(v); return `$${params.length}`; };

  if (category && category !== 'all') where.push(`category = ${add(String(category))}`);
  if (status === 'low') where.push('stock <= 2');
  else if (status && status !== 'all') where.push(`status = ${add(String(status))}`);
  if (q) {
    const t = add(likeTerm(q));
    where.push(`(lower(name) LIKE ${t} OR lower(sku) LIKE ${t} OR lower(material) LIKE ${t} OR slug LIKE ${t})`);
  }
  const order = {
    name: 'name ASC',
    'price-asc': 'price ASC',
    'price-desc': 'price DESC',
    'stock-asc': 'stock ASC',
  }[sort] || 'updated_at DESC';

  const { rows } = await query(
    `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}, id`,
    params
  );
  res.json(rows.map(productFromRow));
}));

// GET /api/admin/products/:id
router.get('/:id', ah(async (req, res) => {
  res.json(await getProduct(req.params.id));
}));

// POST /api/admin/products — naya product
router.post('/', ah(async (req, res) => {
  const { errors, value } = validateProduct(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);
  const data = await prepare(value);

  const placeholders = COLS.map((_, i) => `$${i + 2}`).join(', ');
  const { rows } = await query(
    `INSERT INTO products (id, ${COLS.join(', ')}) VALUES ($1, ${placeholders}) RETURNING *`,
    [newProductId(), ...colValues(data)]
  );
  res.status(201).json(productFromRow(rows[0]));
}));

// PUT /api/admin/products/:id — poora product update
router.put('/:id', ah(async (req, res) => {
  await getProduct(req.params.id); // 404 agar nahi hai
  const { errors, value } = validateProduct(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);
  const data = await prepare(value, req.params.id);

  const sets = COLS.map((c, i) => `${c} = $${i + 2}`).join(', ');
  const { rows } = await query(
    `UPDATE products SET ${sets}, updated_at = now() WHERE id = $1 RETURNING *`,
    [req.params.id, ...colValues(data)]
  );
  res.json(productFromRow(rows[0]));
}));

// PATCH /api/admin/products/:id — list page se jaldi badlaav (price, stock, status, featured)
router.patch('/:id', ah(async (req, res) => {
  const current = await getProduct(req.params.id);
  const { errors, value } = validateProductPatch(req.body, current);
  if (errors.length) throw new HttpError(400, errors[0], errors);

  const keys = Object.keys(value); // sirf price, mrp, stock, status, featured ho sakte hain
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  const { rows } = await query(
    `UPDATE products SET ${sets}, updated_at = now() WHERE id = $1 RETURNING *`,
    [req.params.id, ...keys.map(k => value[k])]
  );
  res.json(productFromRow(rows[0]));
}));

// POST /api/admin/products/:id/duplicate — copy banakar Draft mein rakhta hai
router.post('/:id/duplicate', ah(async (req, res) => {
  const src = await getProduct(req.params.id);
  const base = `${src.slug}-copy`;
  const { rows: taken } = await query('SELECT slug FROM products WHERE slug = $1 OR slug LIKE $2', [base, `${base}-%`]);
  const copy = {
    ...src,
    name: `${src.name} (Copy)`.slice(0, 120),
    slug: uniqueSlug(base, new Set(taken.map(r => r.slug))),
    sku: '',
    status: 'draft',
    featured: false,
  };
  const placeholders = COLS.map((_, i) => `$${i + 2}`).join(', ');
  const { rows } = await query(
    `INSERT INTO products (id, ${COLS.join(', ')}) VALUES ($1, ${placeholders}) RETURNING *`,
    [newProductId(), ...colValues(copy)]
  );
  res.status(201).json(productFromRow(rows[0]));
}));

// DELETE /api/admin/products/:id
// Purane orders par asar nahi — order mein product ki copy (naam, price, photo) save hoti hai.
router.delete('/:id', ah(async (req, res) => {
  const { rowCount } = await query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (!rowCount) throw new HttpError(404, 'Product not found.');
  res.json({ ok: true, id: req.params.id });
}));

export default router;
