import { Router } from 'express';
import { query } from '../db.js';
import { productFromRow, categoryFromRow, likeTerm } from '../models.js';
import { ah } from '../utils/http.js';

const router = Router();

// GET /api/products?category=ring&q=diamond&sort=price-asc&featured=1
// Customer ko sirf "active" (live) products dikhte hain
router.get('/', ah(async (req, res) => {
  const { category, q, sort, featured } = req.query;
  const where = ["status = 'active'"];
  const params = [];
  const add = v => { params.push(v); return `$${params.length}`; };

  if (category && category !== 'all') where.push(`category = ${add(String(category))}`);
  if (featured === '1' || featured === 'true') where.push('featured');
  if (q) {
    const t = add(likeTerm(q));
    where.push(`(lower(name) LIKE ${t} OR lower(material) LIKE ${t} OR lower(description) LIKE ${t}
                 OR lower(category) LIKE ${t} OR lower(tag) LIKE ${t} OR lower(details::text) LIKE ${t})`);
  }

  // Default: naye products pehle
  const order = { 'price-asc': 'price ASC', 'price-desc': 'price DESC' }[sort] || 'created_at DESC';
  const { rows } = await query(`SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${order}, id`, params);
  res.json(rows.map(productFromRow));
}));

// GET /api/products/categories — har category ke saath live products ki ginti
router.get('/categories', ah(async (req, res) => {
  const { rows } = await query(`
    SELECT c.*, count(p.id) FILTER (WHERE p.status = 'active') AS product_count
    FROM categories c LEFT JOIN products p ON p.category = c.id
    GROUP BY c.id
    ORDER BY c.sort_order, c.name`);
  res.json(rows.map(categoryFromRow));
}));

// GET /api/products/:slugOrId
router.get('/:slug', ah(async (req, res) => {
  const { rows } = await query(
    "SELECT * FROM products WHERE status = 'active' AND (slug = $1 OR id = $1) LIMIT 1",
    [req.params.slug]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
  res.json(productFromRow(rows[0]));
}));

export default router;
