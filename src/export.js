'use strict';

// CSV export of orders for the finance team: one row per order line.

const COLUMNS = [
  'order_id',
  'customer_id',
  'status',
  'created_at',
  'sku',
  'quantity',
  'unit_price',
  'line_discount',
  'line_net',
  'order_tax',
  'order_total',
];

function toDecimal(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function escapeField(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function orderRows(order) {
  return order.lines.map((line) => [
    order.id,
    order.customerId,
    order.status,
    order.createdAt,
    line.sku,
    line.quantity,
    toDecimal(line.unitPriceCents),
    toDecimal(line.discountCents),
    toDecimal(line.netCents),
    toDecimal(order.taxCents),
    toDecimal(order.totalCents),
  ]);
}

function ordersToCsv(orders, { since } = {}) {
  const selected = since ? orders.filter((o) => o.createdAt >= since) : orders;
  const rows = [COLUMNS, ...selected.flatMap(orderRows)];
  return rows.map((row) => row.map(escapeField).join(',')).join('\r\n') + '\r\n';
}

module.exports = { COLUMNS, ordersToCsv, escapeField };
