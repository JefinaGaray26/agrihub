// Tests for the low-stock threshold and manual stock adjustment rules in src/lib/validators.js.
// These are AUTOMATED tests of our own code. Whether Supabase accepts the calls must be
// checked with the manual browser tests in docs/M2-BATCH-C-TEST-PLAN.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADJUST_DIRECTIONS,
  toAdjustmentArgs,
  toSignedChange,
  toThresholdPayload,
  validateAdjustment,
  validateThreshold,
} from '../src/lib/validators.js';
import { friendlyDbError } from '../src/lib/dbErrors.js';

function validAdjustment() {
  return { productId: 'p1', direction: 'add', quantity: '5', note: 'Counted again' };
}

// ----- Threshold -----

test('the threshold accepts zero and positive numbers with at most 2 decimals', () => {
  for (const good of ['0', '0.00', '10', '7.5', '12.25', '9999999999.99']) {
    assert.deepEqual(validateThreshold(good), {}, `"${good}" should be accepted`);
  }
});

test('the threshold rejects empty, negative, text, too many decimals and exponents', () => {
  for (const bad of ['', '   ', '-1', 'abc', '1.234', '1e3', '1,000', '+5']) {
    assert.ok(validateThreshold(bad).threshold, `"${bad}" should be rejected`);
  }
});

test('the threshold payload contains only low_stock_threshold', () => {
  const payload = toThresholdPayload(' 7.5 ');
  assert.deepEqual(payload, { low_stock_threshold: 7.5 });
  assert.equal('quantity_available' in payload, false);
  assert.equal('product_id' in payload, false);
  assert.equal('updated_at' in payload, false);
});

// ----- Sign conversion -----

test('add becomes a positive change and subtract becomes a negative change', () => {
  assert.deepEqual(ADJUST_DIRECTIONS, ['add', 'subtract']);
  assert.equal(toSignedChange('add', '5'), 5);
  assert.equal(toSignedChange('subtract', '5'), -5);
  assert.equal(toSignedChange('subtract', ' 2.25 '), -2.25);
  assert.equal(toSignedChange('add', '0.01'), 0.01);
});

test('sign conversion refuses invalid input instead of guessing', () => {
  assert.equal(toSignedChange('multiply', '5'), null);
  assert.equal(toSignedChange('add', '0'), null);
  assert.equal(toSignedChange('add', '-5'), null);
  assert.equal(toSignedChange('add', 'abc'), null);
  assert.equal(toSignedChange('add', '1.234'), null);
  assert.equal(toSignedChange('subtract', ''), null);
});

// ----- Adjustment form -----

test('a complete adjustment form has no errors', () => {
  assert.deepEqual(validateAdjustment(validAdjustment()), {});
  assert.deepEqual(validateAdjustment({ ...validAdjustment(), direction: 'subtract' }), {});
});

test('product and direction are required', () => {
  assert.ok(validateAdjustment({ ...validAdjustment(), productId: '' }).productId);
  assert.ok(validateAdjustment({ ...validAdjustment(), direction: '' }).direction);
  assert.ok(validateAdjustment({ ...validAdjustment(), direction: 'remove' }).direction);
});

test('the quantity must be positive with at most 2 decimals', () => {
  for (const bad of ['', '0', '0.00', '-2', 'abc', '3.456']) {
    assert.ok(validateAdjustment({ ...validAdjustment(), quantity: bad }).quantity, `"${bad}" should be rejected`);
  }
});

test('the reason needs at least 5 characters that are not spaces', () => {
  for (const bad of ['', '     ', 'abcd', ' a b c d ', 'ab cd']) {
    assert.ok(validateAdjustment({ ...validAdjustment(), note: bad }).note, `"${bad}" should be rejected`);
  }
  assert.equal(validateAdjustment({ ...validAdjustment(), note: 'abcde' }).note, undefined);
  assert.equal(validateAdjustment({ ...validAdjustment(), note: 'Spoiled in storage' }).note, undefined);
  assert.ok(validateAdjustment({ ...validAdjustment(), note: 'x'.repeat(501) }).note);
});

// ----- RPC arguments -----

test('RPC arguments use the exact names verified on the live database and a signed change', () => {
  assert.deepEqual(toAdjustmentArgs({ ...validAdjustment(), direction: 'subtract', quantity: ' 2.5 ', note: '  Spoiled  ' }), {
    p_product_id: 'p1',
    p_change: -2.5,
    p_note: 'Spoiled',
  });
  assert.deepEqual(toAdjustmentArgs(validAdjustment()), {
    p_product_id: 'p1',
    p_change: 5,
    p_note: 'Counted again',
  });
});

// ----- Database errors -----

test('the database refusal for negative stock is shown unchanged', () => {
  const message = 'Stock cannot go below zero. Current stock is 3, and the change is -10.';
  assert.equal(friendlyDbError({ code: 'P0001', message }), message);
});

test('permission and network errors from the adjustment call are readable', () => {
  assert.match(friendlyDbError({ code: '42501', message: 'permission denied for function' }), /do not have permission/);
  assert.match(friendlyDbError({ message: 'Failed to fetch' }), /internet connection/);
});
