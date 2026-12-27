import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upiInstructions } from './upi.js';

test('QR and app link use server total and order reference', async () => {
  const merchant = { upiName: 'Test Shop', upiId: 'demo@example' };
  const info = await upiInstructions(merchant, { id: 'TEST-123', totals: { total: 613 } });
  assert.match(info.qrUrl, /^data:image\/png;base64,iVBOR/);
  assert.equal(info.uri, 'upi://pay?pa=demo%40example&pn=Test%20Shop&am=613.00&cu=INR&tn=TEST-123');
  await assert.rejects(upiInstructions(merchant, { totals: { total: 0 } }));
});
