import test from 'node:test';
import assert from 'node:assert/strict';
import { GeliverClient } from '../dist/index.js';

test('getCurrent returns the token organization with or without a default sender', async () => {
  for (const defaultSenderAddressID of ['sender-1', null]) {
    const data = { organizationID: 'org-1', defaultSenderAddressID };
    const client = new GeliverClient({ token: 'test', transport: async (url, init) => {
      assert.equal(new URL(url).pathname, '/api/v1/organizations/me');
      assert.equal(init.method, 'GET');
      assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer test');
      return new Response(JSON.stringify({ result: true, data }));
    } });
    assert.deepEqual(await client.organizations.getCurrent(), data);
  }
});
