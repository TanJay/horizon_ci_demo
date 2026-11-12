'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { applyRate, formatCents, formatDecimal } = require('../src/currency');
const { bulkDiscountRate, priceLine, priceOrder, PricingError } = require('../src/pricing');

test('applyRate rounds half up to the cent', () => {
  assert.equal(applyRate(1000, 825), 83); // 82.5 -> 83
  assert.equal(applyRate(1000, 824), 82); // 82.4 -> 82
  assert.equal(applyRate(0, 1200), 0);
});

test('formatCents renders dollars with thousands separators', () => {
  assert.equal(formatCents(123456), '$1,234.56');
  assert.equal(formatCents(5), '$0.05');
  assert.equal(formatCents(-250), '-$2.50');
});

test('formatDecimal renders plain decimal amounts', () => {
  assert.equal(formatDecimal(123456), '1234.56');
  assert.equal(formatDecimal(7), '0.07');
});

test('no bulk discount below 10 units', () => {
  const line = priceLine({ sku: 'MUG-01', quantity: 9, unitPriceCents: 1999 });
  assert.equal(line.discountBps, 0);
  assert.equal(line.discountCents, 0);
  assert.equal(line.netCents, 17991);
});

test('5% bulk discount at exactly 10 units', () => {
  const line = priceLine({ sku: 'MUG-01', quantity: 10, unitPriceCents: 1999 });
  assert.equal(line.grossCents, 19990);
  assert.equal(line.discountCents, 1000); // 999.5 rounds half up
  assert.equal(line.netCents, 18990);
});

test('12% bulk discount at exactly 50 units', () => {
  const line = priceLine({ sku: 'PEN-10', quantity: 50, unitPriceCents: 400 });
  assert.equal(line.discountBps, 1200);
  assert.equal(line.discountCents, 2400);
  assert.equal(line.netCents, 17600);
});

test('49 units stays on the 5% tier', () => {
  assert.equal(bulkDiscountRate(49), 500);
  assert.equal(bulkDiscountRate(120), 1200);
});

test('order totals apply discounts before tax', () => {
  const order = priceOrder([
    { sku: 'MUG-01', quantity: 2, unitPriceCents: 1250 },
    { sku: 'PEN-10', quantity: 12, unitPriceCents: 300 },
  ]);
  assert.equal(order.subtotalCents, 6100);
  assert.equal(order.discountCents, 180);
  assert.equal(order.taxCents, 488); // 8.25% of 5920 = 488.4
  assert.equal(order.totalCents, 6408);
});

test('custom tax rate is honoured', () => {
  const order = priceOrder([{ sku: 'TEE-M', quantity: 1, unitPriceCents: 2000 }], { taxRateBps: 0 });
  assert.equal(order.taxCents, 0);
  assert.equal(order.totalCents, 2000);
});

test('invalid lines are rejected', () => {
  assert.throws(() => priceOrder([]), PricingError);
  assert.throws(() => priceLine({ sku: 'MUG-01', quantity: 0, unitPriceCents: 100 }), /positive integer/);
  assert.throws(() => priceLine({ sku: 'MUG-01', quantity: 1, unitPriceCents: 1.5 }), /integer of cents/);
});
