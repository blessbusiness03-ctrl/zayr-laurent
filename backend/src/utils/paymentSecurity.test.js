import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { validSignature, matchesPayment, hashToken, validToken, capturedTransition } from './paymentSecurity.js';
import { validateOrderInput } from './validate.js';

test('signature rejects tampering, malformed values and missing secrets', () => {
  const body = 'order_123|pay_123';
  const signature = createHmac('sha256', 'test-secret').update(body).digest('hex');
  assert.equal(validSignature(body, signature, 'test-secret'), true);
  assert.equal(validSignature(body + 'x', signature, 'test-secret'), false);
  for (const sig of ['', 'xyz', null, 'a'.repeat(63)]) assert.equal(validSignature(body, sig, 'test-secret'), false);
  assert.equal(validSignature(body, signature, ''), false);
});
test('payment must be captured and match the stored order, amount and currency', () => {
  const row = { gateway_order_id: 'order_123', totals: { total: 500 } };
  const payment = { id: 'pay_123', order_id: 'order_123', currency: 'INR', amount: 50000, status: 'captured' };
  assert.equal(matchesPayment(row, payment), true);
  for (const change of [{ status: 'authorized' }, { order_id: 'order_other' }, { currency: 'USD' }, { amount: 500 }, { id: '../bad' }]) {
    assert.equal(matchesPayment(row, { ...payment, ...change }), false);
  }
});
test('checkout tokens are validated and stored as hashes', () => {
  const token = '12345678-abcd-1234-abcd-123456789012';
  assert.equal(validToken(token), true);
  assert.equal(validToken('short'), false);
  assert.equal(validToken(null), false);
  assert.equal(hashToken(token).length, 64);
  assert.notEqual(hashToken(token), token);
});
test('duplicate callbacks do not reconfirm, and late payments never revive cancelled orders', () => {
  assert.equal(capturedTransition({ status: 'shipped', payment_status: 'paid' }), null);
  assert.equal(capturedTransition({ status: 'cancelled', payment_status: 'refund_required' }), null);
  assert.equal(capturedTransition({ status: 'pending', payment_status: 'unpaid' }).paymentStatus, 'paid');
  const late = capturedTransition({ status: 'cancelled', payment_status: 'unpaid' });
  assert.equal(late.status, 'cancelled');
  assert.equal(late.paymentStatus, 'refund_required');
});
test('only the two supported prepaid methods are accepted', () => {
  const body = { customer: { name: 'Test Buyer', phone: '9876543210', address: '123 Test Street', city: 'Mumbai', state: 'Maharashtra', pincode: '400001' }, items: [{ productId: 'p1', qty: 1 }] };
  for (const paymentMethod of ['RAZORPAY', 'UPI_MANUAL']) assert.deepEqual(validateOrderInput({ ...body, paymentMethod }).errors, []);
  for (const paymentMethod of ['COD', 'PREPAID', '', undefined]) assert.ok(validateOrderInput({ ...body, paymentMethod }).errors.some(e => e.includes('Only prepaid')));
});
