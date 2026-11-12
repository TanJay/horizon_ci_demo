'use strict';

// All monetary values are handled as integer cents. Rates are expressed in
// basis points (1 bp = 0.01%), so 825 bps is an 8.25% tax rate.

const BPS_DENOMINATOR = 10000;

function assertCents(value, label = 'amount') {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`${label} must be an integer number of cents, got ${value}`);
  }
}

// Returns the share of `cents` given by `rateBps`, rounded half up to the cent.
function applyRate(cents, rateBps) {
  assertCents(cents);
  if (!Number.isInteger(rateBps) || rateBps < 0) {
    throw new RangeError(`rate must be a non-negative integer of basis points, got ${rateBps}`);
  }
  return Math.floor((cents * rateBps + BPS_DENOMINATOR / 2) / BPS_DENOMINATOR);
}

function formatCents(cents) {
  assertCents(cents);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100).toLocaleString('en-US');
  const fraction = String(abs % 100).padStart(2, '0');
  return `${sign}$${whole}.${fraction}`;
}

// Plain decimal string without a currency symbol, e.g. 1250 -> "12.50".
function formatDecimal(cents) {
  assertCents(cents);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function sumCents(values) {
  return values.reduce((total, value) => {
    assertCents(value);
    return total + value;
  }, 0);
}

module.exports = { applyRate, assertCents, formatCents, formatDecimal, sumCents, BPS_DENOMINATOR };
