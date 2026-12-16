// Tests for the pure cart rules in src/lib/cart.js. Run with: npm test
// These are AUTOMATED tests of our own code. The cart screens and the real database check
// are covered by the manual tests in docs/M3-BATCH-B1-TEST-PLAN.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CART_MAX_LINES,
  addLine,
  cartStorageKey,
  formatCents,
  groupByFarm,
  groupsTotalCents,
  lineSubtotalCents,
  parseQuantity,
  parseStoredCart,
  removeLine,
  sanitizeLines,
  serializeCart,
  setLineQuantity,
  updateSnapshots,
} from '../src/lib/cart.js';

const CATEGORY = '3f9a1c2e-1111-4222-8333-444455556666';
const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';

function product(overrides = {}) {
  return {
    productId: ID1,
    categoryId: CATEGORY,
    categoryName: 'Herbs and Spices',
    name: 'Basil',
    description: '',
    unit: 'bundle',
    price: '60.00',
    imageUrl: '',
    quantity: 7,
    farmName: 'Demo Test Farm',
    ...overrides,
  };
}

function fakeId(number) {
  return `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

// ----- Quantities -----

test('good quantities are accepted as numbers', () => {
  assert.equal(parseQuantity('1'), 1);
  assert.equal(parseQuantity(' 2.5 '), 2.5);
  assert.equal(parseQuantity('0.01'), 0.01);
  assert.equal(parseQuantity(5), 5);
  assert.equal(parseQuantity(0.1 + 0.2), 0.3);
});

test('bad quantities are refused', () => {
  for (const bad of ['', ' ', '0', '0.00', '-1', 'abc', '1.234', '1e3', '1,5', '10000000000', 0, -2, 0.001, NaN, Infinity, null, undefined]) {
    assert.equal(parseQuantity(bad), null, `${String(bad)} should be refused`);
  }
});

// ----- Adding: never two lines for one product -----

test('adding a product creates a line with a snapshot for display', () => {
  const { lines, error } = addLine([], product(), 2);
  assert.equal(error, '');
  assert.equal(lines.length, 1);
  assert.deepEqual(lines[0], {
    productId: ID1,
    quantity: 2,
    name: 'Basil',
    unit: 'bundle',
    price: 60,
    farmName: 'Demo Test Farm',
    categoryId: CATEGORY,
    stock: 7,
  });
});

test('adding the same product again increases the quantity and never creates a duplicate line', () => {
  let lines = addLine([], product(), 1).lines;
  lines = addLine(lines, product(), 2).lines;
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 3);
  assert.equal(new Set(lines.map((line) => line.productId)).size, lines.length);
});

test('quantities are added without floating point errors', () => {
  let lines = addLine([], product({ quantity: 10 }), 0.1).lines;
  lines = addLine(lines, product({ quantity: 10 }), 0.2).lines;
  assert.equal(lines[0].quantity, 0.3);
});

test('a quantity above the stock shown on the marketplace is refused and the cart is unchanged', () => {
  const start = addLine([], product(), 1).lines;
  const result = addLine(start, product(), 8);
  assert.match(result.error, /Only 7 bundle available/);
  assert.equal(result.lines, start);
});

test('the message counts what is already in the cart', () => {
  const start = addLine([], product(), 5).lines;
  const result = addLine(start, product(), 3);
  assert.match(result.error, /already have 5 bundle in your cart/);
  assert.match(result.error, /Only 7 bundle available/);
  assert.equal(result.lines, start);
});

test('exactly the available stock can be added', () => {
  assert.equal(addLine([], product(), 7).error, '');
});

test('invalid quantities are refused when adding', () => {
  for (const bad of ['', '0', '-3', 'abc', '2.555']) {
    const result = addLine([], product(), bad);
    assert.ok(result.error, `${bad} should be refused`);
    assert.deepEqual(result.lines, []);
  }
});

test('the cart holds at most 30 different products, but an existing line can still grow', () => {
  let lines = [];
  for (let index = 1; index <= CART_MAX_LINES; index += 1) {
    lines = addLine(lines, product({ productId: fakeId(index), quantity: 100 }), 1).lines;
  }
  assert.equal(lines.length, 30);
  const refused = addLine(lines, product({ productId: fakeId(31), quantity: 100 }), 1);
  assert.match(refused.error, /up to 30 different products/);
  assert.equal(refused.lines.length, 30);
  const grown = addLine(lines, product({ productId: fakeId(1), quantity: 100 }), 1);
  assert.equal(grown.error, '');
  assert.equal(grown.lines.find((line) => line.productId === fakeId(1)).quantity, 2);
});

test('adding refreshes the saved price and stock from the newest marketplace data', () => {
  const old = addLine([], product({ price: '50.00' }), 1).lines;
  const next = addLine(old, product({ price: '60.00', quantity: 9 }), 1).lines;
  assert.equal(next[0].price, 60);
  assert.equal(next[0].stock, 9);
  assert.equal(next[0].quantity, 2);
});

// ----- Changing and removing -----

test('the quantity of a line can be changed', () => {
  const start = addLine([], product(), 1).lines;
  const result = setLineQuantity(start, ID1, '2.5');
  assert.equal(result.error, '');
  assert.equal(result.lines[0].quantity, 2.5);
});

test('changing to an invalid quantity or an unknown product is refused', () => {
  const start = addLine([], product(), 1).lines;
  assert.ok(setLineQuantity(start, ID1, '0').error);
  assert.ok(setLineQuantity(start, ID1, 'abc').error);
  assert.match(setLineQuantity(start, ID2, '1').error, /not in your cart/);
  assert.equal(setLineQuantity(start, ID1, '0').lines, start);
});

test('a line can be removed', () => {
  let lines = addLine([], product(), 1).lines;
  lines = addLine(lines, product({ productId: ID2, name: 'Mint' }), 1).lines;
  assert.deepEqual(removeLine(lines, ID1).map((line) => line.productId), [ID2]);
  assert.deepEqual(removeLine(lines, 'unknown'), lines);
});

test('updateSnapshots refreshes display data but never the quantity, and leaves unfound lines alone', () => {
  let lines = addLine([], product({ price: '50.00' }), 3).lines;
  lines = addLine(lines, product({ productId: ID2, name: 'Mint', quantity: 20 }), 1).lines;
  const next = updateSnapshots(lines, { [ID1]: product({ price: '65.50', quantity: 4, name: 'Sweet Basil' }) });
  assert.equal(next[0].price, 65.5);
  assert.equal(next[0].stock, 4);
  assert.equal(next[0].name, 'Sweet Basil');
  assert.equal(next[0].quantity, 3);
  assert.equal(next[1], lines[1]);
});

// ----- Saving and loading -----

test('the storage key belongs to one user', () => {
  assert.equal(cartStorageKey('abc'), 'agrihub.cart.v1.abc');
  assert.notEqual(cartStorageKey('abc'), cartStorageKey('def'));
});

test('a saved cart loads back exactly', () => {
  const lines = addLine(addLine([], product(), 2).lines, product({ productId: ID2, name: 'Mint', unit: 'kg', price: '12.50' }), 1.5).lines;
  assert.deepEqual(parseStoredCart(serializeCart(lines)), lines);
});

test('damaged or missing storage gives an empty cart instead of an error', () => {
  for (const bad of [null, undefined, '', 'not json', '{"version":1}', '{"lines":"x"}', '42', 'null']) {
    assert.deepEqual(parseStoredCart(bad), [], `${String(bad)} should give an empty cart`);
  }
});

test('stored data is cleaned: bad lines dropped, duplicates merged, extra fields removed', () => {
  const raw = [
    { productId: ID1, quantity: 1, name: 'Basil', unit: 'bundle', price: 60, farmName: 'F', categoryId: CATEGORY, stock: 7, evil: '<script>' },
    { productId: ID1, quantity: 2, name: 'Basil', unit: 'bundle', price: 60 },
    { productId: 'not-a-uuid', quantity: 1, name: 'x', unit: 'kg', price: 1 },
    { productId: ID2, quantity: -1, name: 'Mint', unit: 'kg', price: 1 },
    { productId: fakeId(5), quantity: '2', name: 'Bad price', unit: 'kg', price: -4 },
    { productId: fakeId(6), quantity: 1, name: 'x'.repeat(500), unit: 'kg', price: 1, categoryId: 'bad' },
    null,
    'text',
  ];
  const lines = sanitizeLines(raw);
  assert.deepEqual(lines.map((line) => line.productId), [ID1, fakeId(6)]);
  assert.equal(lines[0].quantity, 3);
  assert.equal('evil' in lines[0], false);
  assert.equal(lines[1].name.length, 200);
  assert.equal(lines[1].categoryId, '');
  assert.deepEqual(sanitizeLines('nope'), []);
});

test('stored data is limited to 30 lines', () => {
  const raw = Array.from({ length: 40 }, (_, index) => ({ productId: fakeId(index + 1), quantity: 1, name: 'P', unit: 'kg', price: 1 }));
  assert.equal(sanitizeLines(raw).length, 30);
});

// ----- Totals in whole cents -----

test('line totals are calculated in cents', () => {
  assert.equal(lineSubtotalCents(3, 0.1), 30);
  assert.equal(lineSubtotalCents(12.5, 45.5), 56875);
  assert.equal(lineSubtotalCents(2, 60), 12000);
  assert.equal(formatCents(56875), '₱568.75');
  assert.equal(formatCents(0), '₱0.00');
});

test('lines are grouped by farm, sorted by farm name, with a subtotal each', () => {
  let lines = addLine([], product({ productId: ID1, farmName: 'Green Acres', price: '10.00', quantity: 50 }), 2).lines;
  lines = addLine(lines, product({ productId: ID2, farmName: 'Demo Test Farm', price: '60.00' }), 1).lines;
  lines = addLine(lines, product({ productId: fakeId(3), farmName: 'Green Acres', price: '5.50', quantity: 50 }), 4).lines;
  lines = addLine(lines, product({ productId: fakeId(4), farmName: '', price: '1.00', quantity: 50 }), 1).lines;
  const groups = groupByFarm(lines);
  assert.deepEqual(groups.map((group) => group.label), ['Demo Test Farm', 'Farm name not provided', 'Green Acres']);
  assert.deepEqual(groups.map((group) => group.subtotalCents), [6000, 100, 4200]);
  assert.equal(groupsTotalCents(groups), 10300);
});

test('grouping can use a different price and can leave some lines out of the total', () => {
  let lines = addLine([], product({ productId: ID1, price: '10.00', quantity: 50 }), 2).lines;
  lines = addLine(lines, product({ productId: ID2, price: '99.00', quantity: 50 }), 1).lines;
  const groups = groupByFarm(lines, { priceFor: () => 20, counts: (line) => line.productId === ID1 });
  assert.equal(groups[0].lines.length, 2);
  assert.equal(groups[0].subtotalCents, 4000);
});
