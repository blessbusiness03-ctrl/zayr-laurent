import { config } from './config.js';
import { tx } from './db.js';
import { HttpError } from './utils/http.js';
import { matchesPayment, capturedTransition } from './utils/paymentSecurity.js';

export function paymentOptions() {
  const p = config.payments;
  return {
    razorpay: Boolean(p.razorpayKeyId && p.razorpayKeySecret && p.webhookSecret),
    manualUpi: Boolean(/^[\w.\-]+@[\w.\-]+$/.test(p.upiId) && p.upiName.trim()),
  };
}

export async function gateway(path, body) {
  const p = config.payments;
  if (!p.razorpayKeyId || !p.razorpayKeySecret) throw new HttpError(409, 'Razorpay is not configured yet.');
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${Buffer.from(`${p.razorpayKeyId}:${p.razorpayKeySecret}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new HttpError(409, 'Payment provider is unavailable. Please retry using the same order.');
  return response.json();
}

// Both signed webhooks and checkout verification use the same locked, idempotent update.
export async function recordCaptured(payment) {
  return tx(async client => {
    const { rows } = await client.query('SELECT * FROM orders WHERE gateway_order_id = $1 FOR UPDATE', [payment.order_id]);
    const row = rows[0];
    if (!row || !matchesPayment(row, payment)) throw new HttpError(400, 'Payment does not match this order.');
    const transition = capturedTransition(row);
    if (!transition) return row;
    const { status, paymentStatus, note } = transition;
    const history = [...row.status_history, { status, at: new Date().toISOString(), note }];
    const { rows: updated } = await client.query(
      'UPDATE orders SET status=$2, payment_status=$3, payment_reference=$4, status_history=$5, updated_at=now() WHERE id=$1 RETURNING *',
      [row.id, status, paymentStatus, payment.id, JSON.stringify(history)]
    );
    return updated[0];
  });
}
