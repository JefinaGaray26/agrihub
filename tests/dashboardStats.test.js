// Tests for the dashboard number helpers in src/lib/dashboardStats.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newestOrders, orderTotal, summarizeInventory, summarizeOrders } from '../src/lib/dashboardStats.js';

function order(status, payment_status, items, shipping_fee = 0, created_at = '2026-12-01T00:00:00Z') {
  return { status, payment_status, shipping_fee, created_at, order_items: items };
}

test('an order total is items plus shipping', () => {
  assert.equal(orderTotal(order('pending', 'unpaid', [{ quantity: '2', unit_price: '50.00' }, { quantity: 1.5, unit_price: 10 }], '30.00')), 145);
});

test('an order with no items or bad numbers totals 0, not NaN', () => {
  assert.equal(orderTotal({}), 0);
  assert.equal(orderTotal(order('pending', 'unpaid', [{ quantity: 'x', unit_price: 5 }])), 0);
});

test('orders are counted by status group', () => {
  const summary = summarizeOrders([
    order('pending', 'unpaid', []),
    order('confirmed', 'unpaid', []),
    order('preparing', 'unpaid', []),
    order('out_for_delivery', 'unpaid', []),
    order('completed', 'paid', []),
    order('cancelled', 'unpaid', []),
  ]);
  assert.deepEqual(
    [summary.total, summary.pending, summary.inProgress, summary.completed, summary.cancelled],
    [6, 1, 3, 1, 1],
  );
});

test('only paid, not cancelled orders count as money received; open orders are counted separately', () => {
  const summary = summarizeOrders([
    order('completed', 'paid', [{ quantity: 2, unit_price: 100 }], 50),
    order('cancelled', 'paid', [{ quantity: 1, unit_price: 999 }]),
    order('pending', 'unpaid', [{ quantity: 1, unit_price: 40 }], 10),
    order('completed', 'unpaid', [{ quantity: 1, unit_price: 70 }]),
    order('out_for_delivery', 'paid', [{ quantity: 1, unit_price: 500 }]),
  ]);
  assert.equal(summary.paidTotal, 750);
  assert.equal(summary.openTotal, 50);
});

test('empty or missing order lists give zeros', () => {
  assert.deepEqual(summarizeOrders([]), summarizeOrders(undefined));
  assert.equal(summarizeOrders([]).total, 0);
});

test('inventory rows are classified with the shared stock rule', () => {
  const counts = summarizeInventory([
    { quantity_available: 0, low_stock_threshold: 5 },
    { quantity_available: 3, low_stock_threshold: 5 },
    { quantity_available: 20, low_stock_threshold: 5 },
    { quantity_available: null, low_stock_threshold: 5 },
  ]);
  assert.deepEqual(counts, { total: 4, ok: 1, low: 1, out: 1, unknown: 1 });
});

test('the newest orders come first and the list is limited', () => {
  const rows = [
    order('pending', 'unpaid', [], 0, '2026-12-01T00:00:00Z'),
    order('pending', 'unpaid', [], 0, '2026-12-03T00:00:00Z'),
    order('pending', 'unpaid', [], 0, '2026-12-02T00:00:00Z'),
  ];
  const result = newestOrders(rows, 2);
  assert.deepEqual(result.map((row) => row.created_at), ['2026-12-03T00:00:00Z', '2026-12-02T00:00:00Z']);
  assert.equal(rows[0].created_at, '2026-12-01T00:00:00Z');
});
