import assert from 'node:assert/strict';
import test from 'node:test';
import { GeliverClient, verifyWebhookSignature } from '../dist/index.js';

test('verifies the backend signature over the original bytes and delivery ID', (t) => {
  const now = t.mock.method(Date, 'now', () => 1700000000 * 1000);
  const body = Buffer.from('{"x":1}');
  const headers = {
    'X-Geliver-Timestamp': '1700000000',
    'x-geliver-delivery-id': 'delivery',
    'X-Geliver-Signature': 'v1=6ba2ba74a63da70c48428ef13db428c27dbf0d07119b151d8b63612e5261ad65',
  };
  const verify = (data = body, fields = headers, secret = 'secret') =>
    verifyWebhookSignature(data, fields, { secret });
  assert.ok(verify());
  assert.equal(verify(Buffer.from('{"x": 1}')), false);
  assert.equal(verify(body, { ...headers, 'x-geliver-delivery-id': 'other' }), false);
  assert.equal(verify(body, headers, 'wrong'), false);
  for (const signature of ['', 'v2=' + '0'.repeat(64), 'v1=' + 'z'.repeat(64)]) {
    assert.equal(verify(body, { ...headers, 'X-Geliver-Signature': signature }), false);
  }
  assert.equal(verifyWebhookSignature(body, {}), false);
  assert.equal(verifyWebhookSignature(body, {}, { enableVerification: false }), true);
  for (const delta of [-301, -300, 300, 301]) {
    now.mock.mockImplementation(() => (1700000000 + delta) * 1000);
    assert.equal(verify(), Math.abs(delta) <= 300);
  }
});

test('sends the subscription ID for a signed test delivery', async () => {
  const client = new GeliverClient({ token: 'test', transport: async (url, init) => {
    assert.equal(new URL(url).pathname, '/api/v1/webhook');
    assert.equal(init.method, 'PUT');
    assert.deepEqual(JSON.parse(init.body), { id: 'hook-1' });
    return new Response('{"result":true}');
  } });
  await client.webhooks.test({ id: 'hook-1' });
});
