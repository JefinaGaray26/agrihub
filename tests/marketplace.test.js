// Tests for the pure marketplace rules in src/lib/marketplace.js. Run with: npm test
// These are AUTOMATED tests of our own code. They cannot prove the real database function works:
// that needs the manual browser tests in docs/M3-BATCH-A-TEST-PLAN.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGE_SIZE,
  SEARCH_MAX_LENGTH,
  buildMarketplaceQuery,
  farmLabel,
  isUuid,
  normalizeProduct,
  normalizeSearch,
  parseMarketplaceParams,
  parsePage,
  priceLabel,
  productInitial,
  safeImageUrl,
  shortDescription,
  splitPage,
  stockLabel,
  toRpcParams,
} from '../src/lib/marketplace.js';

const CATEGORY = '3f9a1c2e-1111-4222-8333-444455556666';

// ----- Search text -----

test('blank or missing search becomes null, which the database treats as "no search"', () => {
  assert.equal(normalizeSearch(''), null);
  assert.equal(normalizeSearch('   '), null);
  assert.equal(normalizeSearch(null), null);
  assert.equal(normalizeSearch(undefined), null);
});

test('search text is trimmed and limited to 100 characters', () => {
  assert.equal(SEARCH_MAX_LENGTH, 100);
  assert.equal(normalizeSearch('  tomato  '), 'tomato');
  assert.equal(normalizeSearch('x'.repeat(250)).length, 100);
});

// ----- Page numbers and web address -----

test('page numbers start at 1 and bad values fall back to 1', () => {
  assert.equal(parsePage('3'), 3);
  for (const bad of ['', null, undefined, 'abc', '0', '-2', '1.5', '1e9', 'NaN']) {
    assert.equal(parsePage(bad), 1, `"${bad}" should become page 1`);
  }
});

test('the web address is read safely', () => {
  assert.deepEqual(parseMarketplaceParams(new URLSearchParams('')), { search: '', categoryId: '', page: 1 });
  assert.deepEqual(parseMarketplaceParams(new URLSearchParams(`q=%20tomato%20&category=${CATEGORY}&page=4`)), {
    search: 'tomato',
    categoryId: CATEGORY,
    page: 4,
  });
});

test('a category that is not a valid id in the web address is ignored', () => {
  assert.equal(parseMarketplaceParams(new URLSearchParams('category=not-a-uuid')).categoryId, '');
  assert.equal(parseMarketplaceParams(new URLSearchParams("category=1' OR '1'='1")).categoryId, '');
  assert.equal(parseMarketplaceParams(new URLSearchParams('page=abc')).page, 1);
});

test('building the web address leaves out default values', () => {
  assert.equal(buildMarketplaceQuery({}).toString(), '');
  assert.equal(buildMarketplaceQuery({ search: ' ', categoryId: '', page: 1 }).toString(), '');
  assert.equal(buildMarketplaceQuery({ search: 'red onion', page: 3 }).toString(), 'q=red+onion&page=3');
  assert.equal(
    buildMarketplaceQuery({ categoryId: CATEGORY }).toString(),
    `category=${CATEGORY}`,
  );
  assert.equal(buildMarketplaceQuery({ categoryId: 'bad', page: 0 }).toString(), '');
});

test('reading what was built gives the same values back', () => {
  const original = { search: 'herbs & spices', categoryId: CATEGORY, page: 2 };
  const roundTrip = parseMarketplaceParams(buildMarketplaceQuery(original));
  assert.deepEqual(roundTrip, original);
});

// ----- Parameters for the database function -----

test('the database parameters use the exact names and one extra row', () => {
  assert.equal(PAGE_SIZE, 12);
  assert.deepEqual(toRpcParams({ search: '  tomato ', categoryId: CATEGORY, page: 1 }), {
    p_category_id: CATEGORY,
    p_search: 'tomato',
    p_limit: 13,
    p_offset: 0,
  });
});

test('no filters are sent as null', () => {
  assert.deepEqual(toRpcParams({}), { p_category_id: null, p_search: null, p_limit: 13, p_offset: 0 });
  assert.deepEqual(toRpcParams({ search: '   ', categoryId: 'bad' }), {
    p_category_id: null,
    p_search: null,
    p_limit: 13,
    p_offset: 0,
  });
});

test('the offset moves by one page at a time', () => {
  assert.equal(toRpcParams({ page: 1 }).p_offset, 0);
  assert.equal(toRpcParams({ page: 2 }).p_offset, 12);
  assert.equal(toRpcParams({ page: 5 }).p_offset, 48);
  assert.equal(toRpcParams({ page: 'abc' }).p_offset, 0);
});

test('a page size that would break the database limit of 1 to 50 is refused', () => {
  assert.throws(() => toRpcParams({}, 0), RangeError);
  assert.throws(() => toRpcParams({}, 50), RangeError);
  assert.throws(() => toRpcParams({}, 2.5), RangeError);
  assert.equal(toRpcParams({}, 49).p_limit, 50);
});

test('an over-long search is cut to 100 characters before it is sent', () => {
  assert.equal(toRpcParams({ search: 'y'.repeat(300) }).p_search.length, 100);
});

// ----- Pages -----

test('the extra row proves there is a next page and is not shown', () => {
  const thirteen = Array.from({ length: 13 }, (_, index) => ({ id: index }));
  const result = splitPage(thirteen, 12);
  assert.equal(result.rows.length, 12);
  assert.equal(result.hasMore, true);
});

test('exactly one page or less means no next page', () => {
  assert.equal(splitPage(Array.from({ length: 12 }), 12).hasMore, false);
  assert.equal(splitPage(Array.from({ length: 5 }), 12).hasMore, false);
  assert.deepEqual(splitPage([], 12), { rows: [], hasMore: false });
  assert.deepEqual(splitPage(null, 12), { rows: [], hasMore: false });
});

// ----- Showing a product -----

const ROW = {
  product_id: 'p1',
  category_id: CATEGORY,
  category_name: 'Herbs and Spices',
  product_name: 'Basil',
  description: null,
  unit: 'bundle',
  price_per_unit: '60.00',
  image_url: null,
  quantity_available: 7,
  farm_name: 'Demo Test Farm',
};

test('a product is flattened and missing values become safe defaults', () => {
  assert.deepEqual(normalizeProduct(ROW), {
    productId: 'p1',
    categoryId: CATEGORY,
    categoryName: 'Herbs and Spices',
    name: 'Basil',
    description: '',
    unit: 'bundle',
    price: '60.00',
    imageUrl: '',
    quantity: 7,
    farmName: 'Demo Test Farm',
  });
  assert.equal(normalizeProduct({ ...ROW, product_name: null }).name, 'Unnamed product');
});

test('only the farm NAME can reach the screen: location, phone, email and address are never copied', () => {
  const leaky = {
    ...ROW,
    farm_location: 'Secret Road 1',
    phone: '0917 000 0000',
    email: 'farmer@example.com',
    address: 'Private address',
    farmer_id: 'f1',
    full_name: 'Private Person',
  };
  const shown = normalizeProduct(leaky);
  assert.deepEqual(Object.keys(shown).sort(), [
    'categoryId',
    'categoryName',
    'description',
    'farmName',
    'imageUrl',
    'name',
    'price',
    'productId',
    'quantity',
    'unit',
  ]);
  const text = JSON.stringify(shown);
  for (const secret of ['Secret Road', '0917', 'farmer@example.com', 'Private']) {
    assert.equal(text.includes(secret), false, `${secret} must not be shown`);
  }
});

test('image links must be http or https', () => {
  assert.equal(safeImageUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg');
  assert.equal(safeImageUrl('http://example.com/a.jpg'), 'http://example.com/a.jpg');
  for (const bad of ['javascript:alert(1)', 'data:image/png;base64,AAAA', '/images/a.jpg', 'not a url', '', null, undefined]) {
    assert.equal(safeImageUrl(bad), '', `"${bad}" must be ignored`);
  }
});

test('price and stock labels read naturally', () => {
  assert.equal(priceLabel('60.00', 'bundle'), '₱60.00 per bundle');
  assert.equal(priceLabel(45.5, 'kg'), '₱45.50 per kg');
  assert.equal(stockLabel(7, 'bundle'), '7 bundle available');
  assert.equal(stockLabel('12.50', 'kg'), '12.5 kg available');
});

test('a missing farm name has a clear fallback', () => {
  assert.equal(farmLabel('Demo Test Farm'), 'Demo Test Farm');
  assert.equal(farmLabel(''), 'Farm name not provided');
  assert.equal(farmLabel(null), 'Farm name not provided');
});

test('long descriptions are shortened at a word', () => {
  assert.equal(shortDescription('Fresh basil'), 'Fresh basil');
  const long = 'Fresh basil grown without chemicals and picked early in the morning every single day of the week for you';
  const short = shortDescription(long, 60);
  assert.ok(short.endsWith('…'));
  assert.ok(short.length <= 61);
  assert.equal(shortDescription(null), '');
});

test('the placeholder letter is the first letter of the name', () => {
  assert.equal(productInitial('basil'), 'B');
  assert.equal(productInitial('  tomato '), 'T');
  assert.equal(productInitial(''), '?');
  assert.equal(productInitial(null), '?');
});

test('uuid check', () => {
  assert.equal(isUuid(CATEGORY), true);
  assert.equal(isUuid('abc'), false);
  assert.equal(isUuid(null), false);
});
