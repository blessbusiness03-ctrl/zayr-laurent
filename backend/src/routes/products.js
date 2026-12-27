import { normalizePhone, PHONE_RE } from '../utils/validate.js';
import { newId } from '../utils/ids.js';
import { Router } from 'express';
import { query } from '../db.js';
import { productFromRow, categoryFromRow, likeTerm } from '../models.js';
import { ah } from '../utils/http.js';

const router = Router();
const ratedProducts = `SELECT p.*,
  (SELECT count(*) FROM product_reviews WHERE product_id=p.id) AS rating_count,
  (SELECT round(avg(stars),1) FROM product_reviews WHERE product_id=p.id) AS rating
  FROM products p`;

const attempts = new Map();
router.post('/:id/reviews', ah(async (req,res) => {
  const now = Date.now();
  for (const [key, record] of attempts) if(record.expires <= now) attempts.delete(key);
  const record = attempts.get(req.ip) || {count:0, expires:now + 600000};
  if (++record.count > 10 || attempts.size >= 10000) return res.status(429).json({error:'Please wait before retrying.'});
  attempts.set(req.ip, record);
  const {stars, phone, orderId, body = ''} = req.body || {};
  const mobile = normalizePhone(phone);
  if (!PHONE_RE.test(mobile) || typeof orderId !== 'string' || !Number.isInteger(stars) ||
      stars < 1 || stars > 5 || typeof body !== 'string' || body.length > 500)
    return res.status(400).json({error:'Check your order details, rating and review length.'});
  const result = await query(`
    INSERT INTO product_reviews(id,product_id,order_id,stars,body)
    SELECT $1,p.id,o.id,$2,$3 FROM products p JOIN orders o ON o.id=$4
    WHERE p.id=$5 AND p.status='active' AND o.status='delivered'
      AND o.customer->>'phone'=$6 AND o.items @> $7::jsonb
    ON CONFLICT (product_id,order_id) DO NOTHING RETURNING id`,
    [newId(),stars,body.trim(),orderId.trim().toUpperCase(),req.params.id,mobile,JSON.stringify([{productId:req.params.id}])]);
  if (!result.rowCount) return res.status(409).json({error:'Check your delivered order and phone number. Each item can be rated once per order.'});
  res.status(201).json({ok:true});
}));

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
  const { rows } = await query(`${ratedProducts} WHERE ${where.join(' AND ')} ORDER BY ${order}, id`, params);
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
    `${ratedProducts} WHERE status = 'active' AND (slug = $1 OR id = $1) LIMIT 1`,
    [req.params.slug]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Product not found.' });
  const reviews = await query('SELECT id, stars, body, created_at FROM product_reviews WHERE product_id=$1 AND approved ORDER BY created_at DESC LIMIT 20', [rows[0].id]);
  res.json({...productFromRow(rows[0]), reviews: reviews.rows});
}));

export default router;
