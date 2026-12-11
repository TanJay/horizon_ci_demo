'use strict';

const { applyRate, sumCents } = require('./money');

// Bulk discount tiers, highest threshold first. See docs/pricing-rules.md.
const BULK_TIERS = [
  { minQty: 50, rateBps: 1200 },
  { minQty: 10, rateBps: 500 },
];

// Order-level loyalty discount by customer tier, applied after bulk discounts.
const LOYALTY_TIERS = Object.freeze({
  standard: 0,
  silver: 200,
  gold: 500,
});

const DEFAULT_TAX_RATE_BPS = 825;

class PricingError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PricingError';
  }
}

function bulkDiscountRate(quantity) {
  const tier = BULK_TIERS.find((t) => quantity >= t.minQty);
  return tier ? tier.rateBps : 0;
}

function loyaltyDiscountRate(loyaltyTier = 'standard') {
  if (!Object.hasOwn(LOYALTY_TIERS, loyaltyTier)) {
    throw new PricingError(`unknown loyalty tier: ${loyaltyTier}`);
  }
  return LOYALTY_TIERS[loyaltyTier];
}

function validateLine(line) {
  if (!line || typeof line.sku !== 'string' || line.sku.trim() === '') {
    throw new PricingError('line is missing a sku');
  }
  if (!Number.isInteger(line.quantity) || line.quantity < 1) {
    throw new PricingError(`quantity for ${line.sku} must be a positive integer`);
  }
  if (!Number.isInteger(line.unitPriceCents) || line.unitPriceCents < 0) {
    throw new PricingError(`unit price for ${line.sku} must be a non-negative integer of cents`);
  }
}

function priceLine(line) {
  validateLine(line);
  const grossCents = line.unitPriceCents * line.quantity;
  const discountBps = bulkDiscountRate(line.quantity);
  const discountCents = applyRate(grossCents, discountBps);
  return {
    sku: line.sku,
    quantity: line.quantity,
    unitPriceCents: line.unitPriceCents,
    grossCents,
    discountBps,
    discountCents,
    netCents: grossCents - discountCents,
  };
}

function priceOrder(lines, options = {}) {
  const taxRateBps = options.taxRateBps ?? DEFAULT_TAX_RATE_BPS;
  const loyaltyTier = options.loyaltyTier ?? 'standard';
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new PricingError('an order needs at least one line');
  }

  const priced = lines.map(priceLine);
  const subtotalCents = sumCents(priced.map((l) => l.grossCents));
  const bulkDiscountCents = sumCents(priced.map((l) => l.discountCents));
  const loyaltyDiscountCents = applyRate(subtotalCents - bulkDiscountCents, loyaltyDiscountRate(loyaltyTier));
  const discountCents = bulkDiscountCents + loyaltyDiscountCents;
  const taxableCents = subtotalCents - discountCents;
  const taxCents = applyRate(taxableCents, taxRateBps);

  return {
    lines: priced,
    subtotalCents,
    bulkDiscountCents,
    loyaltyTier,
    loyaltyDiscountCents,
    discountCents,
    taxRateBps,
    taxCents,
    totalCents: taxableCents + taxCents,
  };
}

module.exports = {
  BULK_TIERS,
  DEFAULT_TAX_RATE_BPS,
  LOYALTY_TIERS,
  PricingError,
  bulkDiscountRate,
  loyaltyDiscountRate,
  priceLine,
  priceOrder,
};
