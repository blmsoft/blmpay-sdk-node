import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import test from 'node:test';
import BlmPay from '../src/index.js';

test('v2 signs the exact target and body, sends Origin, and enforces explicit idempotency', async (t) => {
  const requests = [];
  const fetchBefore = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchBefore; });
  globalThis.fetch = async (url, opts) => {
    requests.push({ url, ...opts });
    return new Response('{"status":"success","data":{}}');
  };
  assert.throws(() => new BlmPay({ apiKey: '  ', hmacSecret: 'unit-secret' }), /apiKey is required/);
  assert.throws(() => new BlmPay({ apiKey: 'unit-key', hmacSecret: '  ' }), /hmacSecret is required/);
  const client = new BlmPay({
    apiKey: 'unit-key', hmacSecret: 'unit-secret', integrationOrigin: 'https://example.test'
  });
  await assert.rejects(client.createPayment({}, ' '), /Idempotency-Key is required/);
  await assert.rejects(client.createPayout({}, undefined), /Idempotency-Key is required/);
  await assert.rejects(client.quoteUsdtWithdrawal('unused', '1', ''), /Idempotency-Key is required/);
  assert.equal(requests.length, 0);

  await client.getBalance();
  await client.listPayments({ page: 2, search: 'space & slash/' });
  const payload = { reference: 'malipo-é', details: { amount: 5000, currency: 'TZS' } };
  await client.createPayment(payload, ' order-1-attempt-1 ');
  await client.activateUsdt();

  assert.equal(requests[0].url.pathname, '/api/v2/balance');
  assert.equal(requests[1].url.search, '?page=2&search=space+%26+slash%2F');
  assert.equal(requests[2].method, 'POST');
  assert.equal(requests[2].body, JSON.stringify(payload));
  assert.equal(requests[2].headers['Idempotency-Key'], 'order-1-attempt-1');
  assert.equal(requests[3].url.pathname, '/api/v2/usdt/activate');
  assert.equal(requests[3].method, 'POST');
  assert.equal(requests[3].body, undefined);
  assert.equal(requests[3].headers['Content-Type'], undefined);

  const nonces = new Set();
  for (const req of requests) {
    const h = req.headers;
    assert.equal(req.redirect, 'error');
    assert.equal(h.Authorization, 'BLMPay-HMAC unit-key');
    assert.equal(h['X-BLMPay-Origin'], 'https://example.test');
    assert.match(h['X-BLMPay-Timestamp'], /^\d+$/);
    assert.match(h['X-BLMPay-Nonce'], /^[0-9a-f]{48}$/);
    nonces.add(h['X-BLMPay-Nonce']);
    const hash = createHash('sha256').update(req.body ?? '', 'utf8').digest('hex');
    const canonical = [req.method, req.url.pathname + req.url.search, h['X-BLMPay-Timestamp'], h['X-BLMPay-Nonce'], hash].join('\n');
    assert.equal(h['X-BLMPay-Signature'], createHmac('sha256', 'unit-secret').update(canonical).digest('hex'));
  }
  assert.equal(nonces.size, requests.length);
});
