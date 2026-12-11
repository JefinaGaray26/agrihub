// Tests for the pure stock helpers in src/lib/stock.js. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MOVEMENT_LABELS,
  MOVEMENT_TYPES,
  classifyStock,
  countByStatus,
  formatSignedQuantity,
  movementKind,
  movementLabel,
  movementReference,
  normalizeInventoryRows,
  shortId,
  summarizeStockByUnit,
} from '../src/lib/stock.js';

// ----- Low-stock and out-of-stock classification -----

test('zero or negative stock is out of stock, even if the threshold is 0', () => {
  assert.equal(classifyStock(0, 10), 'out');
  assert.equal(classifyStock('0.00', 0), 'out');
  assert.equal(classifyStock(-1, 10), 'out');
});

test('stock above zero and at or below the threshold is low stock', () => {
  assert.equal(classifyStock(10, 10), 'low');
  assert.equal(classifyStock(0.5, 10), 'low');
  assert.equal(classifyStock('7.5', '10'), 'low');
});

test('stock above the threshold is in stock', () => {
  assert.equal(classifyStock(10.01, 10), 'ok');
  assert.equal(classifyStock(100, 10), 'ok');
  assert.equal(classifyStock(1, 0), 'ok');
});

test('missing or invalid stock is unknown instead of breaking', () => {
  assert.equal(classifyStock(null, 10), 'unknown');
  assert.equal(classifyStock(undefined, 10), 'unknown');
  assert.equal(classifyStock('abc', 10), 'unknown');
  assert.equal(classifyStock('', 10), 'unknown');
});

// ----- Movement labels and signs -----

test('all six database movement types have readable labels', () => {
  assert.deepEqual(MOVEMENT_TYPES.sort(), [
    'harvest_adjustment',
    'harvest_in',
    'harvest_reversal',
    'manual_adjustment',
    'order_cancel_in',
    'order_out',
  ]);
  assert.equal(movementLabel('harvest_in'), 'Harvest recorded');
  assert.equal(movementLabel('harvest_adjustment'), 'Harvest corrected');
  assert.equal(movementLabel('harvest_reversal'), 'Harvest voided');
  assert.equal(movementLabel('order_out'), 'Sold (order)');
  assert.equal(movementLabel('order_cancel_in'), 'Returned (order cancelled)');
  assert.equal(movementLabel('manual_adjustment'), 'Manual adjustment');
  assert.equal(Object.keys(MOVEMENT_LABELS).length, 6);
});

test('an unknown movement type is made readable and never crashes', () => {
  assert.equal(movementLabel('stock_transfer'), 'Stock transfer');
  assert.equal(movementLabel(''), 'Unknown movement');
  assert.equal(movementLabel(null), 'Unknown movement');
});

test('movement colour follows the direction of the change', () => {
  assert.equal(movementKind(5), 'success');
  assert.equal(movementKind('-2.5'), 'danger');
  assert.equal(movementKind(0), 'neutral');
  assert.equal(movementKind('abc'), 'neutral');
});

test('signed quantities show a plus or minus sign and the unit', () => {
  assert.equal(formatSignedQuantity(12.5, 'kg'), '+12.5 kg');
  assert.equal(formatSignedQuantity(-3, 'kg'), '-3 kg');
  assert.equal(formatSignedQuantity('-0.5', 'sack'), '-0.5 sack');
  assert.equal(formatSignedQuantity(null), '—');
});

test('a movement reference names the harvest or the order, with a short id', () => {
  assert.equal(shortId('3f9a1c2e-1111-2222-3333-444455556666'), '3f9a1c2e');
  assert.equal(movementReference({ harvest_id: '3f9a1c2e-1111', order_id: null }), 'Harvest #3f9a1c2e');
  assert.equal(movementReference({ harvest_id: null, order_id: 'abcdef12-9999' }), 'Order #abcdef12');
  assert.equal(movementReference({ harvest_id: null, order_id: null }), '');
});

// ----- Inventory rows and totals -----

const RAW = [
  {
    product_id: 'p2',
    quantity_available: '4.00',
    low_stock_threshold: '10.00',
    updated_at: '2026-12-11T01:00:00Z',
    products: { id: 'p2', name: 'Tomato', unit: 'kg', categories: { name: 'Vegetables' } },
  },
  {
    product_id: 'p1',
    quantity_available: 0,
    low_stock_threshold: 10,
    updated_at: null,
    products: [{ id: 'p1', name: 'Banana', unit: 'bundle', categories: [{ name: 'Fruits' }] }],
  },
  {
    product_id: 'p3',
    quantity_available: 25.5,
    low_stock_threshold: 10,
    updated_at: null,
    products: { id: 'p3', name: 'Onion', unit: 'kg', categories: null },
  },
];

test('inventory rows are flattened, classified and sorted by product name', () => {
  const rows = normalizeInventoryRows(RAW);
  assert.deepEqual(rows.map((row) => row.name), ['Banana', 'Onion', 'Tomato']);
  assert.deepEqual(rows.map((row) => row.status), ['out', 'ok', 'low']);
  assert.equal(rows[0].category, 'Fruits');
  assert.equal(rows[1].category, '');
  assert.equal(rows[2].unit, 'kg');
});

test('normalizeInventoryRows accepts empty input', () => {
  assert.deepEqual(normalizeInventoryRows(null), []);
  assert.deepEqual(normalizeInventoryRows([]), []);
});

test('status counts add up', () => {
  assert.deepEqual(countByStatus(normalizeInventoryRows(RAW)), { out: 1, low: 1, ok: 1, unknown: 0 });
});

test('stock totals are kept separate for each unit and never mixed', () => {
  const totals = summarizeStockByUnit(normalizeInventoryRows(RAW));
  assert.deepEqual(totals, [
    { unit: 'bundle', total: 0, products: 1 },
    { unit: 'kg', total: 29.5, products: 2 },
  ]);
});

test('stock totals avoid floating point errors', () => {
  const totals = summarizeStockByUnit([
    { unit: 'kg', quantity: 0.1 },
    { unit: 'kg', quantity: 0.2 },
  ]);
  assert.deepEqual(totals, [{ unit: 'kg', total: 0.3, products: 2 }]);
});
