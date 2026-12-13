import test from 'node:test';
import assert from 'node:assert/strict';
import { GeliverClient } from '../dist/index.js';

test('balance keeps the balance and debt together', async () => {
  const body = { result: true, additionalMessage: 'Success', data: '150.75', debt: '36.20' };
  const client = new GeliverClient({ token: 'test', transport: async () => Response.json(body) });
  assert.deepEqual(await client.organizations.getBalance('org'), body);
});

test('lists keep unpaginated envelopes and wrap bare arrays', async () => {
  for (const body of [{ result: true, data: [{ id: 'x' }] }, [], [{ id: 'x' }]]) {
    const client = new GeliverClient({ token: 'test', transport: async () => Response.json(body) });
    for (const request of [
      () => client.geo.listCities('TR'),
      () => client.geo.listDistricts('TR', '34'),
      () => client.providers.listAccounts(),
      () => client.parcelTemplates.list(),
      () => client.addresses.list(),
      () => client.shipments.list(),
    ]) {
      assert.deepEqual(await request(), Array.isArray(body) ? { data: body } : body);
    }
  }
});

test('validation failures and failed purchases are never replayed', async () => {
  for (const status of [200, 400, 503]) {
    let calls = 0;
    const client = new GeliverClient({ token: 'test', transport: async () => {
      calls++;
      return Response.json({ result: false, code: 'INVALID', message: 'Invalid input' }, { status });
    } });
    await assert.rejects(client.transactions.acceptOffer('offer'), { code: 'INVALID' });
    assert.equal(calls, 1);
    if (status !== 503) {
      await assert.rejects(client.organizations.getBalance('org'), { code: 'INVALID' });
      assert.equal(calls, 2);
    }
  }
});

test('retryable reads get a fresh timeout per attempt', async () => {
  const signals = [];
  const client = new GeliverClient({ token: 'test', timeoutMs: 100, transport: async (_url, init) => {
    signals.push(init.signal);
    if (signals.length === 1) return Response.json({}, { status: 429 });
    return Response.json({ result: true, data: { id: 's' } });
  } });
  assert.equal((await client.shipments.get('s')).id, 's');
  assert.equal(signals.length, 2);
  assert.notEqual(signals[0], signals[1]);
  assert.ok(signals.every(signal => !signal.aborted));
});

test('timeout covers the response body even with a caller signal', async () => {
  const caller = new AbortController();
  let calls = 0;
  const client = new GeliverClient({ token: 'test', timeoutMs: 10, transport: async (_url, init) => {
    calls++;
    return new Response(new ReadableStream({
      start(stream) {
        init.signal.addEventListener('abort', () => stream.error(init.signal.reason));
      },
    }));
  } });
  await assert.rejects(client.http.request('GET', '/cities', { signal: caller.signal }), { name: 'AbortError' });
  assert.equal(caller.signal.aborted, false);
  caller.abort();
  await assert.rejects(client.http.request('GET', '/cities', { signal: caller.signal }), { name: 'AbortError' });
  assert.equal(calls, 1);
});

test('the SDK times out even if a custom transport ignores cancellation', { timeout: 1000 }, async () => {
  const client = new GeliverClient({
    token: 'test', timeoutMs: 10,
    transport: async () => ({ ok: true, text: () => new Promise(() => {}) }),
  });
  await assert.rejects(client.shipments.get('s'), { name: 'AbortError' });
});
