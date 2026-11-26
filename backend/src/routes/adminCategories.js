import { Router } from 'express';
import { query } from '../db.js';
import { categoryFromRow } from '../models.js';
import { validateCategory } from '../utils/validate.js';
import { slugify, uniqueSlug } from '../utils/slug.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

const WITH_COUNTS = `
  SELECT c.*, count(p.id) AS product_count, count(p.id) FILTER (WHERE p.status = 'active') AS live_count
  FROM categories c LEFT JOIN products p ON p.category = c.id`;

async function getWithCounts(id) {
  const { rows } = await query(`${WITH_COUNTS} WHERE c.id = $1 GROUP BY c.id`, [id]);
  return rows[0] && categoryFromRow(rows[0]);
}

async function nameTaken(name, exceptId = null) {
  const { rowCount } = await query(
    'SELECT 1 FROM categories WHERE lower(name) = lower($1) AND id IS DISTINCT FROM $2',
    [name, exceptId]
  );
  return rowCount > 0;
}

// GET /api/admin/categories
router.get('/', ah(async (req, res) => {
  const { rows } = await query(`${WITH_COUNTS} GROUP BY c.id ORDER BY c.sort_order, c.name`);
  res.json(rows.map(categoryFromRow));
}));

// POST /api/admin/categories
router.post('/', ah(async (req, res) => {
  const { errors, value } = validateCategory(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);
  if (await nameTaken(value.name)) throw new HttpError(409, `A category named "${value.name}" already exists.`);

  // id = URL mein dikhne wala naam (jaise /shop?category=nose-pin). Ek baar banne ke baad nahi badalta.
  const base = slugify(value.name);
  const { rows: taken } = await query('SELECT id FROM categories WHERE id = $1 OR id LIKE $2', [base, `${base}-%`]);
  const id = uniqueSlug(base, new Set(taken.map(r => r.id)));

  await query('INSERT INTO categories (id, name, image, sort_order) VALUES ($1,$2,$3,$4)',
    [id, value.name, value.image, value.sortOrder]);
  res.status(201).json(await getWithCounts(id));
}));

// PUT /api/admin/categories/:id
router.put('/:id', ah(async (req, res) => {
  const { errors, value } = validateCategory(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);
  if (await nameTaken(value.name, req.params.id)) throw new HttpError(409, `A category named "${value.name}" already exists.`);

  const { rowCount } = await query(
    'UPDATE categories SET name = $2, image = $3, sort_order = $4 WHERE id = $1',
    [req.params.id, value.name, value.image, value.sortOrder]
  );
  if (!rowCount) throw new HttpError(404, 'Category not found.');
  res.json(await getWithCounts(req.params.id));
}));

// DELETE /api/admin/categories/:id — sirf tab jab koi product us category mein na ho
router.delete('/:id', ah(async (req, res) => {
  const cat = await getWithCounts(req.params.id);
  if (!cat) throw new HttpError(404, 'Category not found.');
  if (cat.productCount > 0) {
    throw new HttpError(409, `This category still has ${cat.productCount} product(s). Move them to another category or delete them first.`);
  }
  await query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
}));

export default router;
