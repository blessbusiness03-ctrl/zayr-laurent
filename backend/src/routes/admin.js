import { Router } from 'express';
import { query, tx } from '../db.js';
import { orderFromRow, enquiryFromRow, likeTerm } from '../models.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

// Kaunsa status kis status mein badal sakta hai
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

// GET /api/admin/stats
router.get('/stats', ah(async (req, res) => {
  const [orders, byStatus, products, lowStock, recent, enquiries] = await Promise.all([
    query(`
      SELECT count(*) AS total,
             coalesce(sum((totals->>'total')::int) FILTER (WHERE status <> 'cancelled' AND payment_status = 'paid'), 0) AS revenue,
             -- "Aaj" India ke time ke hisaab se
             count(*) FILTER (WHERE created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')) AS today
      FROM orders`),
    query('SELECT status, count(*) AS n FROM orders GROUP BY status'),
    query(`
      SELECT count(*) AS total,
             count(*) FILTER (WHERE status = 'active') AS live,
             count(*) FILTER (WHERE status = 'draft') AS draft,
             count(*) FILTER (WHERE status = 'active' AND stock = 0) AS out_of_stock
      FROM products`),
    query(`SELECT id, name, stock, images->>0 AS image FROM products WHERE status = 'active' AND stock <= 2 ORDER BY stock, name`),
    query(`SELECT id, customer->>'name' AS name, (totals->>'total')::int AS total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 5`),
    query('SELECT count(*) AS n FROM enquiries'),
  ]);

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map(s => [s, 0]));
  byStatus.rows.forEach(r => { statusCounts[r.status] = r.n; });
  const o = orders.rows[0];
  const p = products.rows[0];

  res.json({
    totalOrders: o.total,
    todayOrders: o.today,
    revenue: Number(o.revenue),
    byStatus: statusCounts,
    products: { total: p.total, live: p.live, draft: p.draft, outOfStock: p.out_of_stock },
    lowStock: lowStock.rows.map(r => ({ ...r, image: r.image || '' })),
    recentOrders: recent.rows.map(r => ({ ...r, createdAt: r.created_at.toISOString(), created_at: undefined })),
    newEnquiries: enquiries.rows[0].n,
  });
}));

// GET /api/admin/orders?status=pending&q=priya
router.get('/orders', ah(async (req, res) => {
  const { status, q } = req.query;
  const where = [];
  const params = [];
  const add = v => { params.push(v); return `$${params.length}`; };

  if (status && status !== 'all') where.push(`status = ${add(String(status))}`);
  if (req.query.paymentStatus && req.query.paymentStatus !== 'all') where.push(`payment_status = ${add(String(req.query.paymentStatus))}`);
  if (q) {
    const t = add(likeTerm(q));
    where.push(`(lower(id) LIKE ${t} OR lower(customer->>'name') LIKE ${t} OR customer->>'phone' LIKE ${t})`);
  }
  const { rows } = await query(
    `SELECT * FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 500`,
    params
  );
  res.json(rows.map(orderFromRow));
}));

// PATCH /api/admin/orders/:id/status  { status, note }
router.patch('/orders/:id/status', ah(async (req, res) => {
  const newStatus = String(req.body?.status || '');
  const note = String(req.body?.note || '').trim().slice(0, 200);

  const updated = await tx(async client => {
    const { rows } = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Order not found.');
    const order = orderFromRow(rows[0]);

    if (newStatus !== 'cancelled' && order.paymentMethod !== 'COD' && order.paymentStatus !== 'paid') {
      throw new HttpError(409, 'Verify the prepaid payment before confirming or shipping this order.');
    }

    if (!TRANSITIONS[order.status]?.includes(newStatus)) {
      throw new HttpError(400, `An order cannot move from "${order.status}" to "${newStatus}".`);
    }

    // Cancel hone par stock wapas (product delete ho chuka ho to chhod do)
    if (newStatus === 'cancelled') {
      for (const line of order.items) {
        await client.query('UPDATE products SET stock = stock + $1, updated_at = now() WHERE id = $2', [line.qty, line.productId]);
      }
    }
    // COD order deliver hua matlab paisa mil gaya
    const paymentStatus = newStatus === 'cancelled' && order.paymentStatus === 'paid' ? 'refund_required'
      : newStatus === 'delivered' && order.paymentMethod === 'COD' ? 'paid' : order.paymentStatus;
    const now = new Date().toISOString();
    const history = [...order.statusHistory, { status: newStatus, at: now, note }];

    const { rows: out } = await client.query(
      `UPDATE orders SET status = $2, status_history = $3, payment_status = $4, updated_at = $5 WHERE id = $1 RETURNING *`,
      [order.id, newStatus, JSON.stringify(history), paymentStatus, now]
    );
    return orderFromRow(out[0]);
  });

  res.json(updated);
}));

router.patch('/orders/:id/payment', ah(async (req, res) => {
  const action = req.body?.action;
  if (!['approve', 'reject'].includes(action)) throw new HttpError(400, 'Choose approve or reject.');
  const result = await tx(async client => {
    const { rows } = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
    const row = rows[0];
    if (!row || row.payment_method !== 'UPI_MANUAL' || row.status !== 'pending' || row.payment_status !== 'verification_pending') {
      throw new HttpError(409, 'This order is not awaiting manual payment verification.');
    }
    const approved = action === 'approve';
    const status = approved ? 'confirmed' : 'pending';
    const note = approved ? `Seller verified UPI reference ${row.payment_reference} against bank receipt` : `Seller rejected UPI reference ${row.payment_reference}. Customer may submit the correct reference.`;
    const history = [...row.status_history, { status, at: new Date().toISOString(), note }];
    const { rows: updated } = await client.query(
      'UPDATE orders SET status=$2, payment_status=$3, payment_reference=$4, status_history=$5, updated_at=now() WHERE id=$1 RETURNING *',
      [row.id, status, approved ? 'paid' : 'unpaid', approved ? row.payment_reference : null, JSON.stringify(history)]
    );
    return orderFromRow(updated[0]);
  });
  res.json(result);
}));

// GET /api/admin/enquiries
router.get('/enquiries', ah(async (req, res) => {
  const { rows } = await query('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 500');
  res.json(rows.map(enquiryFromRow));
}));

router.get('/reviews', ah(async (req,res) => {
  const { rows } = await query(`SELECT r.id,p.name,r.stars,r.body,r.approved,r.media,r.permission,r.response,(SELECT count(*) FROM review_feedback f WHERE f.review_id=r.id AND f.action='report') AS reports
    FROM product_reviews r JOIN products p ON p.id=r.product_id
    ORDER BY r.created_at DESC`);
  res.json(rows);
}));
router.patch('/reviews/:id', ah(async (req,res) => {
  if (typeof req.body?.approved !== 'boolean') throw new HttpError(400,'Invalid review status.');
  await query('UPDATE product_reviews SET approved=$1,response=coalesce($3,response) WHERE id=$2',[req.body.approved,req.params.id,typeof req.body.response==='string'?req.body.response.trim().slice(0,500):null]);
  res.json({ok:true});
}));

export default router;
