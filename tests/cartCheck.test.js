// Tests for the cart availability check ("Option A") in src/lib/cartCheck.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCAN_PAGE_SIZE, evaluateCart, isCartReady, planCategoryScans, scanCart, summarizeEvaluation } from '../src/lib/cartCheck.js';
import { toRpcParams } from '../src/lib/marketplace.js';

const C1 = '3f9a1c2e-1111-4222-8333-444455556666';
const C2 = '4a0b2d3f-2222-4333-8444-555566667777';

function id(number) {
  return `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

function marketProduct(number, categoryId = C1, overrides = {}) {
  return { productId: id(number), categoryId, name: `P${number}`, unit: 'kg', price: '10.00', quantity: 5, farmName: 'F', ...overrides };
}

function cartLine(number, categoryId = C1, overrides = {}) {
  return { productId: id(number), quantity: 2, name: `P${number}`, unit: 'kg', price: 10, farmName: 'F', categoryId, stock: 5, ...overrides };
}

// A fake marketplace. "catalog" is the list of products the database function would return.
function fakeMarket(catalog) {
  const calls = [];
  return {
    calls,
    fetchPage: async ({ categoryId, limit, offset }) => {
      calls.push({ categoryId, limit, offset });
      const rows = catalog.filter((product) => !categoryId || product.categoryId === categoryId);
      return rows.slice(offset, offset + limit);
    },
  };
}

test('cart products are grouped by category', () => {
  const plan = planCategoryScans([cartLine(1, C1), cartLine(2, C2), cartLine(3, C1), cartLine(4, '')]);
  assert.deepEqual([...plan.keys()], [C1, C2, '']);
  assert.deepEqual([...plan.get(C1)], [id(1), id(3)]);
});

test('a product on the first page is found with one request', async () => {
  const market = fakeMarket([marketProduct(1), marketProduct(2)]);
  const scan = await scanCart([cartLine(1)], market.fetchPage);
  assert.deepEqual(Object.keys(scan.found), [id(1)]);
  assert.deepEqual(scan.incompleteCategories, []);
  assert.deepEqual(market.calls, [{ categoryId: C1, limit: 49, offset: 0 }]);
});

test('the check pages through a long category and stops as soon as everything is found', async () => {
  const catalog = Array.from({ length: 120 }, (_, index) => marketProduct(index + 1));
  const market = fakeMarket(catalog);
  const scan = await scanCart([cartLine(110)], market.fetchPage);
  assert.ok(scan.found[id(110)]);
  assert.deepEqual(market.calls.map((call) => call.offset), [0, 49, 98]);
});

test('a product that is not in the whole list is unavailable, not unchecked', async () => {
  const market = fakeMarket([marketProduct(1)]);
  const scan = await scanCart([cartLine(99)], market.fetchPage);
  assert.deepEqual(scan.found, {});
  assert.deepEqual(scan.incompleteCategories, []);
  assert.equal(evaluateCart([cartLine(99)], scan)[0].status, 'unavailable');
});

test('a list that is exactly one full page is followed by one more request to be sure', async () => {
  const catalog = Array.from({ length: SCAN_PAGE_SIZE }, (_, index) => marketProduct(index + 1));
  const market = fakeMarket(catalog);
  const scan = await scanCart([cartLine(99)], market.fetchPage);
  assert.equal(market.calls.length, 2);
  assert.deepEqual(scan.incompleteCategories, []);
});

test('the safety limit stops a huge category and marks the product as unchecked instead of unavailable', async () => {
  const catalog = Array.from({ length: 1000 }, (_, index) => marketProduct(index + 1));
  const market = fakeMarket(catalog);
  const scan = await scanCart([cartLine(900)], market.fetchPage, { maxPages: 3 });
  assert.equal(market.calls.length, 3);
  assert.deepEqual(scan.incompleteCategories, [C1]);
  assert.equal(evaluateCart([cartLine(900)], scan)[0].status, 'unchecked');
});

test('each category is read separately', async () => {
  const market = fakeMarket([marketProduct(1, C1), marketProduct(2, C2)]);
  const scan = await scanCart([cartLine(1, C1), cartLine(2, C2)], market.fetchPage);
  assert.deepEqual(Object.keys(scan.found).sort(), [id(1), id(2)]);
  assert.deepEqual(market.calls.map((call) => call.categoryId), [C1, C2]);
});

test('a line without a category is looked for in the whole marketplace', async () => {
  const market = fakeMarket([marketProduct(1, C1), marketProduct(2, C2)]);
  const scan = await scanCart([cartLine(2, '')], market.fetchPage);
  assert.ok(scan.found[id(2)]);
  assert.equal(market.calls[0].categoryId, '');
});

// ----- Evaluating the cart -----

test('a product that is fine is ok', () => {
  const lines = [cartLine(1)];
  const result = evaluateCart(lines, { found: { [id(1)]: marketProduct(1) }, incompleteCategories: [] });
  assert.equal(result[0].status, 'ok');
  assert.deepEqual(result[0].issues, []);
});

test('not enough stock is detected with the available amount', () => {
  const lines = [cartLine(1, C1, { quantity: 6 })];
  const result = evaluateCart(lines, { found: { [id(1)]: marketProduct(1, C1, { quantity: 4 }) }, incompleteCategories: [] });
  assert.equal(result[0].status, 'low_stock');
  assert.equal(result[0].available, 4);
});

test('exactly the available stock is fine', () => {
  const lines = [cartLine(1, C1, { quantity: 5 })];
  const result = evaluateCart(lines, { found: { [id(1)]: marketProduct(1) }, incompleteCategories: [] });
  assert.equal(result[0].status, 'ok');
});

test('a price change is detected, in either direction', () => {
  const lines = [cartLine(1, C1, { price: 10 }), cartLine(2, C1, { price: 10 })];
  const found = { [id(1)]: marketProduct(1, C1, { price: '12.00' }), [id(2)]: marketProduct(2, C1, { price: '9.50' }) };
  const result = evaluateCart(lines, { found, incompleteCategories: [] });
  assert.deepEqual(result.map((item) => item.status), ['price_changed', 'price_changed']);
  assert.equal(result[0].currentPrice, 12);
});

test('the same price written differently is not a change', () => {
  const lines = [cartLine(1, C1, { price: 60 })];
  const result = evaluateCart(lines, { found: { [id(1)]: marketProduct(1, C1, { price: '60.00' }) }, incompleteCategories: [] });
  assert.equal(result[0].status, 'ok');
});

test('low stock and a price change together keep both issues, with low stock as the status', () => {
  const lines = [cartLine(1, C1, { quantity: 6, price: 10 })];
  const result = evaluateCart(lines, { found: { [id(1)]: marketProduct(1, C1, { quantity: 4, price: '11.00' }) }, incompleteCategories: [] });
  assert.equal(result[0].status, 'low_stock');
  assert.deepEqual(result[0].issues, ['low_stock', 'price_changed']);
});

test('the summary counts problems and only unavailable or low stock lines block checkout', () => {
  const evaluations = [
    { productId: 'a', status: 'ok', issues: [] },
    { productId: 'b', status: 'unavailable', issues: [] },
    { productId: 'c', status: 'low_stock', issues: ['low_stock', 'price_changed'] },
    { productId: 'd', status: 'price_changed', issues: ['price_changed'] },
    { productId: 'e', status: 'unchecked', issues: [] },
  ];
  assert.deepEqual(summarizeEvaluation(evaluations), { unavailable: 1, lowStock: 1, priceChanged: 2, unchecked: 1, blocking: 2 });
  assert.equal(isCartReady(evaluations), false);
});

test('a cart with only price changes or unchecked lines can go on; an empty cart cannot', () => {
  assert.equal(isCartReady([{ productId: 'a', status: 'price_changed', issues: ['price_changed'] }]), true);
  assert.equal(isCartReady([{ productId: 'a', status: 'unchecked', issues: [] }]), true);
  assert.equal(isCartReady([]), false);
});

// The cart screen scans through listMarketplaceProducts(), which asks the database for one extra row
// (p_limit = page size + 1) and the database accepts at most 50. A scan page of 50 would be refused.
test('the default scan page size is accepted by the marketplace request builder', () => {
  const params = toRpcParams({ categoryId: C1, page: 1 }, SCAN_PAGE_SIZE);
  assert.equal(params.p_limit, 50);
  assert.equal(params.p_offset, 0);
  assert.throws(() => toRpcParams({ categoryId: C1, page: 1 }, SCAN_PAGE_SIZE + 1), RangeError);
});
