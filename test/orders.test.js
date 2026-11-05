'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { Inventory, InsufficientStockError } = require('../src/inventory');
const { OrderService, ValidationError } = require('../src/orders');

function makeService(stock = { 'MUG-01': 100, 'PEN-10': 500 }) {
  const catalog = new Map([
    ['MUG-01', { name: 'Enamel mug', unitPriceCents: 1250 }],
    ['PEN-10', { name: 'Gel pen (10 pack)', unitPriceCents: 300 }],
  ]);
  let seq = 0;
  return new OrderService({
    catalog,
    inventory: new Inventory(stock),
    newId: () => `ord-${++seq}`,
    now: () => new Date('2026-11-02T09:30:00Z'),
  });
}

test('createOrder prices the cart and reserves stock', () => {
  const service = makeService();
  const order = service.createOrder({
    customerId: 'c-1001',
    items: [
      { sku: 'MUG-01', quantity: 2 },
      { sku: 'PEN-10', quantity: 12 },
    ],
  });
  assert.equal(order.id, 'ord-1');
  assert.equal(order.status, 'pending');
  assert.equal(order.totalCents, 6408);
  assert.equal(service.inventory.available('PEN-10'), 488);
});

test('getOrder returns stored orders', () => {
  const service = makeService();
  const { id } = service.createOrder({ customerId: 'c-1', items: [{ sku: 'MUG-01', quantity: 1 }] });
  assert.equal(service.getOrder(id).customerId, 'c-1');
  assert.equal(service.getOrder('missing'), null);
});

test('validation rejects bad input', () => {
  const service = makeService();
  assert.throws(() => service.createOrder({ items: [] }), ValidationError);
  assert.throws(() => service.createOrder({ customerId: 'c', items: [{ sku: 'X', quantity: 1 }] }), /unknown sku/);
  assert.throws(() => service.createOrder({ customerId: 'c', items: [{ sku: 'MUG-01', quantity: -2 }] }), ValidationError);
});

test('out-of-stock orders are not stored', () => {
  const service = makeService({ 'MUG-01': 1 });
  assert.throws(
    () => service.createOrder({ customerId: 'c', items: [{ sku: 'MUG-01', quantity: 2 }] }),
    InsufficientStockError,
  );
  assert.equal(service.orders.size, 0);
});

test('cancelOrder releases the reservation', () => {
  const service = makeService();
  const { id } = service.createOrder({ customerId: 'c', items: [{ sku: 'MUG-01', quantity: 4 }] });
  service.cancelOrder(id);
  assert.equal(service.getOrder(id).status, 'cancelled');
  assert.equal(service.inventory.available('MUG-01'), 100);
  assert.throws(() => service.cancelOrder(id), /cannot be cancelled/);
});
