// Tests for the display helpers in src/lib/format.js. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatPeso, formatQuantity } from '../src/lib/format.js';

test('formatPeso shows the peso sign and two decimals', () => {
  assert.equal(formatPeso(1234.5), '₱1,234.50');
  assert.equal(formatPeso('45'), '₱45.00');
});

test('formatPeso shows a dash for missing or invalid values', () => {
  assert.equal(formatPeso(null), '—');
  assert.equal(formatPeso(undefined), '—');
  assert.equal(formatPeso(''), '—');
  assert.equal(formatPeso('abc'), '—');
});

test('formatQuantity trims useless zeros and adds the unit', () => {
  assert.equal(formatQuantity(12.5, 'kg'), '12.5 kg');
  assert.equal(formatQuantity('10.00', 'sack'), '10 sack');
  assert.equal(formatQuantity(0), '0');
  assert.equal(formatQuantity(null, 'kg'), '—');
});

test('formatDate reads a plain date as a local date (no day shift)', () => {
  assert.match(formatDate('2026-12-11'), /11/);
  assert.match(formatDate('2026-12-11'), /2026/);
  assert.equal(formatDate(null), '—');
  assert.equal(formatDate('not a date'), '—');
});
