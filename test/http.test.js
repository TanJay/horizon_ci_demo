'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../src/http');
const { Inventory } = require('../src/inventory');
const { OrderService } = require('../src/orders');

async function withServer(fn) {
  const catalog = new Map([['MUG-01', { name: 'Enamel mug', unitPriceCents: 1250 }]]);
  let seq = 0;
  const service = new OrderService({ catalog, inventory: new Inventory({ 'MUG-01': 5 }), newId: () => `ord-${++seq}` });
  const server = createApp(service, { logger: { error() {} } });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const postOrder = (base, body) =>
  fetch(`${base}/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });

test('GET /health', () =>
  withServer(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  }));

test('POST /orders then GET /orders/:id', () =>
  withServer(async (base) => {
    const res = await postOrder(base, JSON.stringify({ customerId: 'c-1', items: [{ sku: 'MUG-01', quantity: 2 }] }));
    assert.equal(res.status, 201);
    assert.equal(res.headers.get('location'), '/orders/ord-1');
    const created = await res.json();
    assert.equal(created.totalCents, 2706);
    assert.equal(created.totalDisplay, '$27.06');

    const fetched = await fetch(`${base}/orders/ord-1`);
    assert.equal(fetched.status, 200);
    assert.equal((await fetched.json()).id, 'ord-1');
  }));

test('error responses', () =>
  withServer(async (base) => {
    assert.equal((await fetch(`${base}/orders/nope`)).status, 404);
    assert.equal((await postOrder(base, '{not json')).status, 400);
    assert.equal((await postOrder(base, JSON.stringify({ customerId: 'c', items: [] }))).status, 400);
    assert.equal(
      (await postOrder(base, JSON.stringify({ customerId: 'c', items: [{ sku: 'MUG-01', quantity: 6 }] }))).status,
      409,
    );
  }));
