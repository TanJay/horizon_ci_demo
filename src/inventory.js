'use strict';

class InsufficientStockError extends Error {
  constructor(sku, requested, available) {
    super(`insufficient stock for ${sku}: requested ${requested}, available ${available}`);
    this.name = 'InsufficientStockError';
    this.sku = sku;
    this.requested = requested;
    this.available = available;
  }
}

class Inventory {
  constructor(initialStock = {}) {
    this.levels = new Map();
    this.reservations = new Map();
    for (const [sku, quantity] of Object.entries(initialStock)) {
      this.addStock(sku, quantity);
    }
  }

  addStock(sku, quantity) {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new RangeError(`stock quantity for ${sku} must be a non-negative integer`);
    }
    const level = this.levels.get(sku) ?? { onHand: 0, reserved: 0 };
    level.onHand += quantity;
    this.levels.set(sku, level);
  }

  available(sku) {
    const level = this.levels.get(sku);
    return level ? level.onHand - level.reserved : 0;
  }

  // Reserves every item or none of them.
  reserve(reservationId, items) {
    if (this.reservations.has(reservationId)) {
      throw new Error(`reservation ${reservationId} already exists`);
    }
    const wanted = new Map();
    for (const { sku, quantity } of items) {
      wanted.set(sku, (wanted.get(sku) ?? 0) + quantity);
    }
    for (const [sku, quantity] of wanted) {
      const available = this.available(sku);
      if (quantity > available) {
        throw new InsufficientStockError(sku, quantity, available);
      }
    }
    for (const [sku, quantity] of wanted) {
      this.levels.get(sku).reserved += quantity;
    }
    this.reservations.set(reservationId, wanted);
  }

  release(reservationId) {
    const held = this.reservations.get(reservationId);
    if (!held) return false;
    for (const [sku, quantity] of held) {
      this.levels.get(sku).reserved -= quantity;
    }
    this.reservations.delete(reservationId);
    return true;
  }

  // Converts a reservation into a shipped quantity.
  commit(reservationId) {
    const held = this.reservations.get(reservationId);
    if (!held) {
      throw new Error(`unknown reservation ${reservationId}`);
    }
    for (const [sku, quantity] of held) {
      const level = this.levels.get(sku);
      level.reserved -= quantity;
      level.onHand -= quantity;
    }
    this.reservations.delete(reservationId);
  }
}

module.exports = { Inventory, InsufficientStockError };
