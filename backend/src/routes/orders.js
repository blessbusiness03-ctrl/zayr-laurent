import { Router } from 'express';
import { query, tx } from '../db.js';
import { orderFromRow } from '../models.js';
import { calcTotals } from '../utils/pricing.js';
import { validateOrderInput, normalizePhone } from '../utils/validate.js';
import { newOrderId } from '../utils/ids.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

// Customer ko dikhane layak order data
export function publicOrder(o) {
  return {
    id: o.id,
    status: o.status,
    statusHistory: o.statusHistory,
    items: o.items,
    totals: o.totals,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    customer: { name: o.customer.name, city: o.customer.city, phone: o.customer.phone },
    createdAt: o.createdAt,
  };
}

// POST /api/orders — naya order
router.post('/', ah(async (req, res) => {
  const { errors, value } = validateOrderInput(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);

  // Prepaid orders must come from a verified payment flow. Never accept a
  // client-provided paid flag or fall back to an unpaid/COD order.
  throw new HttpError(503, 'Prepaid checkout is being set up. No order has been placed and no payment has been taken.');

  const order = await tx(async client => {
    // FOR UPDATE: in products ki rows lock — do log ek saath aakhri piece na khareed sakein
    const ids = value.items.map(i => i.productId);
    const { rows } = await client.query('SELECT * FROM products WHERE id = ANY($1) ORDER BY id FOR UPDATE', [ids]);
    const byId = new Map(rows.map(r => [r.id, r]));

    const lines = value.items.map(({ productId, qty }) => {
      const p = byId.get(productId);
      if (!p || p.status !== 'active') throw new HttpError(400, 'An item in your cart is no longer available. Please refresh your cart.');
      if (p.stock < qty) {
        throw new HttpError(409, p.stock === 0 ? `${p.name} is currently out of stock.` : `Only ${p.stock} of ${p.name} remaining.`);
      }
      return {
        productId: p.id, slug: p.slug, name: p.name, image: p.images?.[0] || '', material: p.material,
        price: p.price, qty, lineTotal: p.price * qty,
      };
    });

    for (const l of lines) {
      await client.query('UPDATE products SET stock = stock - $1, updated_at = now() WHERE id = $2', [l.qty, l.productId]);
    }

    const now = new Date().toISOString();
    const history = [{ status: 'pending', at: now, note: 'Order received' }];
    // Order ID takra jaaye (bahut kam hota hai) to naya ID lekar dobara
    for (let attempt = 0; attempt < 5; attempt++) {
      const { rows: inserted } = await client.query(
        `INSERT INTO orders (id, status, status_history, customer, items, totals, payment_method, payment_status, notes, created_at, updated_at)
         VALUES ($1, 'pending', $2, $3, $4, $5, $6, 'unpaid', $7, $8, $8)
         ON CONFLICT (id) DO NOTHING RETURNING *`,
        [newOrderId(), JSON.stringify(history), JSON.stringify(value.customer), JSON.stringify(lines),
         JSON.stringify(calcTotals(lines)), value.paymentMethod, value.notes, now]
      );
      if (inserted[0]) return orderFromRow(inserted[0]);
    }
    throw new Error('Could not generate a unique order ID');
  });

  console.log(`✓ New order ${order.id} — ₹${order.totals.total} — ${order.customer.name}`);
  res.status(201).json(publicOrder(order));
}));

// GET /api/orders/:id?phone=98xxxxxxxx — order track (phone match hona zaroori)
router.get('/:id', ah(async (req, res) => {
  const id = String(req.params.id).trim().toUpperCase();
  const phone = normalizePhone(req.query.phone);
  const { rows } = await query('SELECT * FROM orders WHERE id = $1', [id]);
  const order = rows[0] && orderFromRow(rows[0]);

  if (!order || !phone || order.customer.phone !== phone) {
    return res.status(404).json({ error: 'We could not find an order with this Order ID and mobile number.' });
  }
  res.json(publicOrder(order));
}));

export default router;
