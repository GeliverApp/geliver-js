import test from 'node:test';
import assert from 'node:assert/strict';
import { GeliverClient } from '../dist/index.js';

test('list shipments preserves pagination and order item IDs', async () => {
  const body = {
    result: true, data: [{ id: 's1', order: { itemIDs: ['item-1'] } }, { id: 's2' }],
    limit: 2, page: 1, totalRows: 2, totalPages: 1,
  };
  const client = new GeliverClient({ token: 'test', transport: async url => {
    assert.equal(new URL(url).pathname, '/api/v1/shipments');
    return Response.json(body);
  } });
  assert.deepEqual(await client.shipments.list(), body);
});
