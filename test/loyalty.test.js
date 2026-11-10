'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { loyaltyDiscountRate, priceOrder, PricingError } = require('../src/pricing');
const { Inventory } = require('../src/inventory');
const { OrderService } = require('../src/orders');

test('loyalty tier rates', () => {
  assert.equal(loyaltyDiscountRate('standard'), 0);
  assert.equal(loyaltyDiscountRate('silver'), 200);
  assert.equal(loyaltyDiscountRate('gold'), 500);
  assert.equal(loyaltyDiscountRate(), 0);
  assert.throws(() => loyaltyDiscountRate('platinum'), PricingError);
});

test('gold customers get 5% off the order before tax', () => {
  const order = priceOrder([{ sku: 'TEE-M', quantity: 3, unitPriceCents: 2000 }], { loyaltyTier: 'gold' });
  assert.equal(order.subtotalCents, 6000);
  assert.equal(order.loyaltyDiscountCents, 300);
  assert.equal(order.discountCents, 300);
  assert.equal(order.taxCents, 470); // 8.25% of 5700 = 470.25
  assert.equal(order.totalCents, 6170);
});

test('loyalty discount is taken after bulk discounts', () => {
  const order = priceOrder([{ sku: 'PEN-10', quantity: 20, unitPriceCents: 300 }], { loyaltyTier: 'silver' });
  assert.equal(order.bulkDiscountCents, 300); // 5% of 6000
  assert.equal(order.loyaltyDiscountCents, 114); // 2% of 5700
  assert.equal(order.discountCents, 414);
  assert.equal(order.totalCents, 6047); // 5586 + 461 tax
});

test('orders default to the standard tier', () => {
  const order = priceOrder([{ sku: 'TEE-M', quantity: 1, unitPriceCents: 2000 }]);
  assert.equal(order.loyaltyTier, 'standard');
  assert.equal(order.loyaltyDiscountCents, 0);
});

test('OrderService passes the customer tier through to pricing', () => {
  const service = new OrderService({
    catalog: new Map([['TEE-M', { name: 'Logo tee, medium', unitPriceCents: 2000 }]]),
    inventory: new Inventory({ 'TEE-M': 10 }),
    newId: () => 'ord-1',
  });
  const order = service.createOrder({ customerId: 'c-77', loyaltyTier: 'gold', items: [{ sku: 'TEE-M', quantity: 3 }] });
  assert.equal(order.loyaltyDiscountCents, 300);
  assert.equal(order.totalCents, 6170);
});
