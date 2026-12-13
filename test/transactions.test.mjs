import test from 'node:test';
import assert from 'node:assert/strict';
import { GeliverClient } from '../dist/index.js';

test('create transaction wraps shipment', async () => {
  const transport = async (_url, init) => {
    const body = JSON.parse(String(init?.body ?? 'null'));
    assert.equal(body.test, undefined);
    assert.equal(body.shipment.test, true);
    assert.equal(body.providerServiceCode, 'SURAT_STANDART');
    assert.equal(body.providerAccountID, 'acc-1');
    assert.equal(body.shipment.providerServiceCode, undefined);
    assert.equal(body.shipment.providerAccountID, undefined);
    assert.equal(body.shipment.order.sourceCode, 'SDK');
    assert.equal(typeof body.shipment.length, 'string');
    assert.equal(typeof body.shipment.weight, 'string');
    return Response.json({ result: true, data: { id: 'tx1', offerID: 'offer-123', isPayed: true } });
  };

  const client = new GeliverClient({ token: 'test', transport });
  const tx = await client.transactions.create({
    senderAddressID: 'sender-1',
    recipientAddress: { name: 'R', phone: '+905000000000', address1: 'A', countryCode: 'TR', cityName: 'Istanbul', cityCode: '34', districtName: 'Esenyurt' },
    length: 10.5,
    weight: 1.25,
    distanceUnit: 'cm',
    massUnit: 'kg',
    test: true,
    providerServiceCode: 'SURAT_STANDART',
    providerAccountID: 'acc-1',
    order: Object.freeze({ orderNumber: 'ORDER-1' }),
  });
  assert.equal(tx.id, 'tx1');
});
