// The "fake client" test: it checks the EXACT parameters sent to the database function,
// without a real Supabase connection. The real client is replaced by a small fake that records every call.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMarketplaceApi } from '../src/lib/marketplaceApi.js';

const CATEGORY = '3f9a1c2e-1111-4222-8333-444455556666';

function row(number) {
  return {
    product_id: `p${number}`,
    category_id: CATEGORY,
    category_name: 'Vegetables',
    product_name: `Product ${number}`,
    description: null,
    unit: 'kg',
    price_per_unit: '10.00',
    image_url: null,
    quantity_available: 5,
    farm_name: 'Demo Test Farm',
  };
}

// A fake client. "rpcResult" is what the fake database function answers.
function fakeClient(rpcResult, categoriesResult = { data: [], error: null }) {
  const calls = [];
  const client = {
    rpc: async (name, args) => {
      calls.push({ kind: 'rpc', name, args });
      return rpcResult;
    },
    from: (table) => ({
      select: (columns) => ({
        order: async (column) => {
          calls.push({ kind: 'from', table, columns, order: column });
          return categoriesResult;
        },
      }),
    }),
  };
  return { client, calls };
}

test('the marketplace call sends exactly the four verified parameters', async () => {
  const { client, calls } = fakeClient({ data: [row(1)], error: null });
  const api = createMarketplaceApi(client);
  await api.listMarketplaceProducts({ search: '  basil ', categoryId: CATEGORY, page: 3 });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'get_marketplace_products');
  assert.deepEqual(calls[0].args, {
    p_category_id: CATEGORY,
    p_search: 'basil',
    p_limit: 13,
    p_offset: 24,
  });
});

test('with no filters the parameters are null, 13 and 0', async () => {
  const { client, calls } = fakeClient({ data: [], error: null });
  await createMarketplaceApi(client).listMarketplaceProducts({});
  assert.deepEqual(calls[0].args, { p_category_id: null, p_search: null, p_limit: 13, p_offset: 0 });
});

test('13 rows give 12 products and a next page; 12 rows give no next page', async () => {
  const thirteen = Array.from({ length: 13 }, (_, index) => row(index + 1));
  const first = await createMarketplaceApi(fakeClient({ data: thirteen, error: null }).client).listMarketplaceProducts({});
  assert.equal(first.products.length, 12);
  assert.equal(first.hasMore, true);
  assert.equal(first.products[0].name, 'Product 1');

  const twelve = thirteen.slice(0, 12);
  const last = await createMarketplaceApi(fakeClient({ data: twelve, error: null }).client).listMarketplaceProducts({});
  assert.equal(last.products.length, 12);
  assert.equal(last.hasMore, false);
});

test('no data at all gives an empty page, not a crash', async () => {
  const result = await createMarketplaceApi(fakeClient({ data: null, error: null }).client).listMarketplaceProducts({});
  assert.deepEqual(result, { products: [], hasMore: false });
});

test('a database error is thrown unchanged so the page can show it', async () => {
  const error = { code: 'P0001', message: 'Only an active customer can browse the marketplace.' };
  const api = createMarketplaceApi(fakeClient({ data: null, error }).client);
  await assert.rejects(() => api.listMarketplaceProducts({}), (thrown) => thrown === error);
});

test('products returned by the fake database never expose extra private fields', async () => {
  const leaky = { ...row(1), farm_location: 'Secret Road', phone: '0917', email: 'a@b.co' };
  const result = await createMarketplaceApi(fakeClient({ data: [leaky], error: null }).client).listMarketplaceProducts({});
  const text = JSON.stringify(result);
  assert.equal(text.includes('Secret Road') || text.includes('0917') || text.includes('a@b.co'), false);
});

test('an invalid page size is refused before anything is sent', async () => {
  const { client, calls } = fakeClient({ data: [], error: null });
  await assert.rejects(() => createMarketplaceApi(client).listMarketplaceProducts({}, 60), RangeError);
  assert.equal(calls.length, 0);
});

test('categories are read from the categories table, sorted by name', async () => {
  const { client, calls } = fakeClient({ data: [], error: null }, { data: [{ id: 'c1', name: 'Fruits' }], error: null });
  const categories = await createMarketplaceApi(client).listCategories();
  assert.deepEqual(categories, [{ id: 'c1', name: 'Fruits' }]);
  assert.deepEqual(calls[0], { kind: 'from', table: 'categories', columns: 'id, name', order: 'name' });
});

test('a categories error is thrown', async () => {
  const error = { message: 'boom' };
  const api = createMarketplaceApi(fakeClient({ data: [], error: null }, { data: null, error }).client);
  await assert.rejects(() => api.listCategories(), (thrown) => thrown === error);
});
