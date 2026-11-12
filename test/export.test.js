'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { COLUMNS, ordersToCsv, escapeField } = require('../src/export');
const { priceOrder } = require('../src/pricing');

function order(id, customerId, createdAt, lines) {
  return { id, customerId, status: 'pending', createdAt, ...priceOrder(lines) };
}

const orders = [
  order('ord-1', 'c-1001', '2026-11-01T10:00:00.000Z', [
    { sku: 'MUG-01', quantity: 2, unitPriceCents: 1250 },
    { sku: 'PEN-10', quantity: 12, unitPriceCents: 300 },
  ]),
  order('ord-2', 'Acme, Inc.', '2026-11-03T08:15:00.000Z', [{ sku: 'TEE-M', quantity: 1, unitPriceCents: 2000 }]),
];

test('header row lists the columns', () => {
  const [header] = ordersToCsv([]).split('\r\n');
  assert.equal(header, COLUMNS.join(','));
});

test('one row per order line with decimal amounts', () => {
  const rows = ordersToCsv(orders).trimEnd().split('\r\n');
  assert.equal(rows.length, 4);
  assert.equal(rows[1], 'ord-1,c-1001,pending,2026-11-01T10:00:00.000Z,MUG-01,2,12.50,0.00,25.00,4.88,64.08');
  assert.equal(rows[2], 'ord-1,c-1001,pending,2026-11-01T10:00:00.000Z,PEN-10,12,3.00,1.80,34.20,4.88,64.08');
});

test('fields containing commas or quotes are escaped', () => {
  assert.equal(escapeField('Acme, Inc.'), '"Acme, Inc."');
  assert.equal(escapeField('6" ruler'), '"6"" ruler"');
  assert.equal(escapeField(null), '');
  assert.match(ordersToCsv(orders), /ord-2,"Acme, Inc\.",pending/);
});

test('since filters by creation time', () => {
  const rows = ordersToCsv(orders, { since: '2026-11-02T00:00:00.000Z' }).trimEnd().split('\r\n');
  assert.equal(rows.length, 2);
  assert.ok(rows[1].startsWith('ord-2,'));
});
