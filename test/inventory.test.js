'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { Inventory, InsufficientStockError } = require('../src/inventory');

test('reserving stock reduces availability but not on-hand', () => {
  const inv = new Inventory({ 'MUG-01': 20 });
  inv.reserve('r1', [{ sku: 'MUG-01', quantity: 5 }]);
  assert.equal(inv.available('MUG-01'), 15);
  assert.equal(inv.levels.get('MUG-01').onHand, 20);
});

test('release returns reserved stock', () => {
  const inv = new Inventory({ 'MUG-01': 20 });
  inv.reserve('r1', [{ sku: 'MUG-01', quantity: 5 }]);
  assert.equal(inv.release('r1'), true);
  assert.equal(inv.available('MUG-01'), 20);
  assert.equal(inv.release('r1'), false);
});

test('reservation is all-or-nothing', () => {
  const inv = new Inventory({ 'MUG-01': 20, 'PEN-10': 3 });
  assert.throws(
    () => inv.reserve('r1', [{ sku: 'MUG-01', quantity: 5 }, { sku: 'PEN-10', quantity: 4 }]),
    InsufficientStockError,
  );
  assert.equal(inv.available('MUG-01'), 20);
  assert.equal(inv.available('PEN-10'), 3);
});

test('duplicate skus in one reservation are summed', () => {
  const inv = new Inventory({ 'PEN-10': 6 });
  assert.throws(() =>
    inv.reserve('r1', [{ sku: 'PEN-10', quantity: 4 }, { sku: 'PEN-10', quantity: 4 }]),
  );
});

test('commit removes the stock permanently', () => {
  const inv = new Inventory({ 'TEE-M': 8 });
  inv.reserve('r1', [{ sku: 'TEE-M', quantity: 3 }]);
  inv.commit('r1');
  assert.equal(inv.available('TEE-M'), 5);
  assert.equal(inv.levels.get('TEE-M').reserved, 0);
});

test('unknown skus have zero availability', () => {
  const inv = new Inventory();
  assert.equal(inv.available('NOPE'), 0);
});
