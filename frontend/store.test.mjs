import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from './src/api/client.js';
import { estimateTotals } from './src/utils/format.js';
import { calcTotals } from '../backend/src/utils/pricing.js';
import { config } from '../backend/src/config.js';

test('catalogue retries transient errors, distinguishes empty stock and recovers on manual retry', async t => {
  const responses = [503, 503, [], 503, [{ id: 'test', price: 499 }], 404];
  const mock = t.mock.method(globalThis, 'fetch', async () => {
    const value = responses.shift();
    return typeof value === 'number' ? Response.json({}, { status: value }) : Response.json(value);
  });
  await assert.rejects(api.products(), { status: 503 });
  assert.equal(mock.mock.callCount(), 2);
  assert.deepEqual(await api.products(), []);
  assert.equal((await api.products())[0].price, 499);
  await assert.rejects(api.product('missing'), { status: 404 });
  assert.equal(mock.mock.callCount(), 6);
});

test('checkout matches server totals on quantity edits and shipping threshold', () => {
  for (const amount of [0, 499, 998, config.pricing.freeShippingMin - 1, config.pricing.freeShippingMin]) {
    assert.deepEqual(estimateTotals(amount, config.pricing), calcTotals([{ lineTotal: amount }]));
  }
});
