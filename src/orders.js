'use strict';

const { randomUUID } = require('node:crypto');
const { priceOrder, DEFAULT_TAX_RATE_BPS } = require('./pricing');

const MAX_LINES = 100;

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

class OrderService {
  constructor({ catalog, inventory, taxRateBps = DEFAULT_TAX_RATE_BPS, newId = randomUUID, now = () => new Date() }) {
    this.catalog = catalog;
    this.inventory = inventory;
    this.taxRateBps = taxRateBps;
    this.newId = newId;
    this.now = now;
    this.orders = new Map();
  }

  validate(input) {
    if (!input || typeof input.customerId !== 'string' || input.customerId.trim() === '') {
      throw new ValidationError('customerId is required');
    }
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new ValidationError('items must be a non-empty array');
    }
    if (input.items.length > MAX_LINES) {
      throw new ValidationError(`an order may contain at most ${MAX_LINES} lines`);
    }
    for (const item of input.items) {
      if (!item || !this.catalog.has(item.sku)) {
        throw new ValidationError(`unknown sku: ${item && item.sku}`);
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        throw new ValidationError(`quantity for ${item.sku} must be a positive integer`);
      }
    }
  }

  createOrder(input) {
    this.validate(input);
    const id = this.newId();

    const lines = input.items.map(({ sku, quantity }) => ({
      sku,
      quantity,
      unitPriceCents: this.catalog.get(sku).unitPriceCents,
    }));
    const pricing = priceOrder(lines, {
      taxRateBps: this.taxRateBps,
      loyaltyTier: input.loyaltyTier,
    });

    this.inventory.reserve(id, input.items);

    const order = {
      id,
      customerId: input.customerId,
      status: 'pending',
      createdAt: this.now().toISOString(),
      ...pricing,
    };
    this.orders.set(id, order);
    return order;
  }

  getOrder(id) {
    return this.orders.get(id) ?? null;
  }

  cancelOrder(id) {
    const order = this.orders.get(id);
    if (!order) return null;
    if (order.status !== 'pending') {
      throw new ValidationError(`order ${id} is ${order.status} and cannot be cancelled`);
    }
    this.inventory.release(id);
    order.status = 'cancelled';
    return order;
  }
}

module.exports = { OrderService, ValidationError };
