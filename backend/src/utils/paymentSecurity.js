import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const hashToken = token => createHash('sha256').update(token).digest('hex');
export const validToken = token => typeof token === 'string' && /^[a-f0-9-]{36,80}$/i.test(token);
export function validSignature(body, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(body).digest(), Buffer.from(signature, 'hex'));
}
export function matchesPayment(row, payment) {
  return payment?.status === 'captured' && payment.currency === 'INR'
    && payment.order_id === row.gateway_order_id
    && payment.amount === Math.round(Number(row.totals.total) * 100)
    && /^pay_[a-zA-Z0-9]+$/.test(payment.id);
}

export function capturedTransition(row) {
  if (row.payment_status === 'paid' || row.payment_status === 'refund_required') return null;
  return row.status === 'cancelled'
    ? { status: 'cancelled', paymentStatus: 'refund_required', note: 'Payment received after cancellation. Seller must refund.' }
    : { status: 'confirmed', paymentStatus: 'paid', note: 'Razorpay payment verified' };
}
