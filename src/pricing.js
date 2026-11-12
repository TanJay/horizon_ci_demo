'use strict';

const { applyRate, sumCents } = require('./currency');

// Bulk discount tiers, highest threshold first. See docs/pricing-rules.md.
const BULK_TIERS = [
  { minQty: 50, rateBps: 1200 },
  { minQty: 10, rateBps: 500 },
];

const DEFAULT_TAX_RATE_BPS = 825;

class PricingError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PricingError';
  }
}

function bulkDiscountRate(quantity) {
  for (const tier of BULK_TIERS) {
    if (quantity >= tier.minQty) {
      return tier.rateBps;
    }
  }
  return 0;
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
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new PricingError('an order needs at least one line');
  }

  const priced = lines.map(priceLine);
  const subtotalCents = sumCents(priced.map((l) => l.grossCents));
  const discountCents = sumCents(priced.map((l) => l.discountCents));
  const taxableCents = subtotalCents - discountCents;
  const taxCents = applyRate(taxableCents, taxRateBps);

  return {
    lines: priced,
    subtotalCents,
    discountCents,
    taxRateBps,
    taxCents,
    totalCents: taxableCents + taxCents,
  };
}

module.exports = {
  BULK_TIERS,
  DEFAULT_TAX_RATE_BPS,
  PricingError,
  bulkDiscountRate,
  priceLine,
  priceOrder,
};
