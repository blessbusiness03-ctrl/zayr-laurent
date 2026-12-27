import { Router } from 'express';
import { query, tx } from '../db.js';
import { orderFromRow } from '../models.js';
import { calcTotals } from '../utils/pricing.js';
import { validateOrderInput, normalizePhone } from '../utils/validate.js';
import { newOrderId } from '../utils/ids.js';
import { ah, HttpError } from '../utils/http.js';
import { config } from '../config.js';
import { hashToken, validToken, validSignature } from '../utils/paymentSecurity.js';
import { paymentOptions, gateway, recordCaptured } from '../payments.js';

const router = Router();
const checkoutAttempts = new Map();
function limitCheckout(req, res, next) {
  const now = Date.now();
  for (const [key, entry] of checkoutAttempts) if (entry.until <= now) checkoutAttempts.delete(key);
  const key = req.ip;
  const entry = checkoutAttempts.get(key) || { count: 0, until: now + 10 * 60_000 };
  if (entry.count >= 10 || (!checkoutAttempts.has(key) && checkoutAttempts.size >= 10000)) {
    return res.status(429).set('Retry-After', '600').json({ error: 'Too many checkout attempts. Please wait and retry your existing order.' });
  }
  entry.count++;
  checkoutAttempts.set(key, entry);
  next();
}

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
router.post('/', limitCheckout, ah(async (req, res) => {
  const { errors, value } = validateOrderInput(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);

  if (!validToken(req.body.checkoutToken)) throw new HttpError(400, 'Invalid checkout session.');
  const tokenHash = hashToken(req.body.checkoutToken);
  const options = paymentOptions();
  if (!(value.paymentMethod === 'RAZORPAY' ? options.razorpay : options.manualUpi)) {
    throw new HttpError(409, 'This payment method is not available yet. Please choose another method.');
  }

  const order = await tx(async client => {
    // Serialize repeated submissions of a checkout, including network retries.
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [tokenHash]);
    const previous = await client.query('SELECT * FROM orders WHERE checkout_token_hash=$1', [tokenHash]);
    if (previous.rows[0]) return orderFromRow(previous.rows[0]);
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
        productId: p.id, slug: p.slug, name: p.name + (p.details?.size ? ' / ' + p.details.size : ''), image: p.images?.[0] || '', material: p.material,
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
        `INSERT INTO orders (id, status, status_history, customer, items, totals, payment_method, payment_status, notes, created_at, updated_at, checkout_token_hash)
         VALUES ($1, 'pending', $2, $3, $4, $5, $6, 'unpaid', $7, $8, $8, $9)
         ON CONFLICT (id) DO NOTHING RETURNING *`,
        [newOrderId(), JSON.stringify(history), JSON.stringify(value.customer), JSON.stringify(lines),
         JSON.stringify(calcTotals(lines)), value.paymentMethod, value.notes, now, tokenHash]
      );
      if (inserted[0]) return orderFromRow(inserted[0]);
    }
    throw new Error('Could not generate a unique order ID');
  });

  console.log(`✓ New order ${order.id} — ₹${order.totals.total} — ${order.customer.name}`);
  res.status(201).json(publicOrder(order));
}));

async function lockedCheckout(client, req) {
  if (!validToken(req.body?.checkoutToken)) throw new HttpError(403, 'Invalid checkout session.');
  const { rows } = await client.query('SELECT * FROM orders WHERE id=$1 AND checkout_token_hash=$2 FOR UPDATE', [req.params.id, hashToken(req.body.checkoutToken)]);
  if (!rows[0]) throw new HttpError(404, 'Checkout not found.');
  return rows[0];
}

// Resume an unpaid order. Payment instructions use the server-calculated total.
router.post('/:id/payment', ah(async (req, res) => {
  const result = await tx(async client => {
    const row = await lockedCheckout(client, req);
    const order = publicOrder(orderFromRow(row));
    if (row.status === 'cancelled' || row.payment_status !== 'unpaid') return { order };
    if (row.payment_method === 'UPI_MANUAL') {
      if (!paymentOptions().manualUpi) throw new HttpError(409, 'Manual UPI is currently unavailable.');
      const p = config.payments;
      const params = new URLSearchParams({ pa: p.upiId, pn: p.upiName, am: Number(row.totals.total).toFixed(2), cu: 'INR', tn: row.id });
      return { order, upi: { id: p.upiId, name: p.upiName, uri: `upi://pay?${params}`, qrUrl: /^https:\/\//.test(p.upiQrUrl) ? p.upiQrUrl : '' } };
    }
    if (row.payment_method !== 'RAZORPAY') throw new HttpError(400, 'Unsupported payment method.');
    if (!row.gateway_order_id) {
      const remote = await gateway('orders', { amount: Math.round(row.totals.total * 100), currency: 'INR', receipt: row.id });
      await client.query('UPDATE orders SET gateway_order_id=$2 WHERE id=$1', [row.id, remote.id]);
      row.gateway_order_id = remote.id;
    }
    return { order, razorpay: { key: config.payments.razorpayKeyId, order_id: row.gateway_order_id, amount: Math.round(row.totals.total * 100), currency: 'INR', name: 'Zayr Laurent', prefill: { name: row.customer.name, contact: row.customer.phone, email: row.customer.email } } };
  });
  res.json(result);
}));

router.post('/:id/verify', ah(async (req, res) => {
  const row = await tx(client => lockedCheckout(client, req));
  const body = req.body;
  if (row.payment_method !== 'RAZORPAY' || !row.gateway_order_id || body.razorpay_order_id !== row.gateway_order_id
      || !/^pay_[a-zA-Z0-9]+$/.test(body.razorpay_payment_id || '')
      || !validSignature(`${row.gateway_order_id}|${body.razorpay_payment_id}`, body.razorpay_signature, config.payments.razorpayKeySecret)) {
    throw new HttpError(400, 'Payment verification failed.');
  }
  const payment = await gateway(`payments/${body.razorpay_payment_id}`);
  if (payment.status !== 'captured') throw new HttpError(409, 'Payment is processing. Do not pay again. Check the order status shortly.');
  res.json(publicOrder(orderFromRow(await recordCaptured(payment))));
}));

router.post('/:id/upi-reference', ah(async (req, res) => {
  const reference = String(req.body?.reference || '').trim();
  if (!/^\d{12}$/.test(reference)) throw new HttpError(400, 'Enter the 12-digit UPI transaction reference (UTR).');
  const result = await tx(async client => {
    const row = await lockedCheckout(client, req);
    if (row.payment_method !== 'UPI_MANUAL' || row.status === 'cancelled') throw new HttpError(409, 'This order cannot accept a UPI reference.');
    if (row.payment_status === 'paid') return row;
    if (row.payment_status === 'verification_pending') {
      if (row.payment_reference === reference) return row;
      throw new HttpError(409, 'A reference is already awaiting review. Please contact the store.');
    }
    const history = [...row.status_history, { status: 'pending', at: new Date().toISOString(), note: 'UPI reference submitted. Awaiting seller verification.' }];
    const { rows } = await client.query("UPDATE orders SET payment_reference=$2, payment_status='verification_pending', status_history=$3, updated_at=now() WHERE id=$1 RETURNING *", [row.id, reference, JSON.stringify(history)]);
    return rows[0];
  });
  res.json(publicOrder(orderFromRow(result)));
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
