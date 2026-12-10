// Tests for the product form rules in src/lib/validators.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCT_UNITS, toProductPayload, validateProduct } from '../src/lib/validators.js';

function validProduct() {
  return {
    name: 'Tomato',
    categoryId: 'cat-1',
    unit: 'kg',
    price: '45.50',
    description: '',
    isListed: false,
  };
}

test('a valid product has no errors', () => {
  assert.deepEqual(validateProduct(validProduct()), {});
});

test('the allowed units match the database list', () => {
  assert.deepEqual(PRODUCT_UNITS, ['kg', 'g', 'piece', 'bundle', 'sack', 'dozen', 'liter']);
});

test('name is required and limited in length', () => {
  assert.ok(validateProduct({ ...validProduct(), name: ' ' }).name);
  assert.ok(validateProduct({ ...validProduct(), name: 'x'.repeat(101) }).name);
});

test('a category is required', () => {
  assert.ok(validateProduct({ ...validProduct(), categoryId: '' }).categoryId);
});

test('an unknown unit is rejected', () => {
  assert.ok(validateProduct({ ...validProduct(), unit: 'ton' }).unit);
});

test('the price must be a positive number with at most 2 decimals', () => {
  for (const bad of ['', '0', '0.00', '-5', 'abc', '1e3', '12.345', '1,000']) {
    assert.ok(validateProduct({ ...validProduct(), price: bad }).price, `price "${bad}" should be rejected`);
  }
  for (const good of ['1', '45.5', '45.50', '9999999999.99']) {
    assert.equal(validateProduct({ ...validProduct(), price: good }).price, undefined, `price "${good}" should be accepted`);
  }
});

test('a very long description is rejected', () => {
  assert.ok(validateProduct({ ...validProduct(), description: 'x'.repeat(501) }).description);
});

test('toProductPayload trims text, converts the price and never includes farmer_id', () => {
  const payload = toProductPayload({ ...validProduct(), name: '  Tomato ', price: ' 45.50 ', isListed: true });
  assert.deepEqual(payload, {
    name: 'Tomato',
    category_id: 'cat-1',
    unit: 'kg',
    price_per_unit: 45.5,
    description: null,
    is_listed: true,
  });
  assert.equal('farmer_id' in payload, false);
});
