// The "fake client" test for the cart availability check: it records the exact parameters sent to the
// database function get_marketplace_products, without a real Supabase connection.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCartApi } from '../src/lib/cartApi.js';

const C1 = '3f9a1c2e-1111-4222-8333-444455556666';
const C2 = '4a0b2d3f-2222-4333-8444-555566667777';

function id(number) {
  return `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
}

function rawRow(number, categoryId = C1) {
  return {
    product_id: id(number),
    category_id: categoryId,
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

function line(number, categoryId = C1) {
  return { productId: id(number), quantity: 1, name: `Product ${number}`, unit: 'kg', price: 10, farmName: 'F', categoryId, stock: 5 };
}

// "responder(args)" returns { data, error } like the real client.
function fakeClient(responder) {
  const calls = [];
  return {
    calls,
    client: {
      rpc: async (name, args) => {
        calls.push({ name, args });
        return responder(args);
      },
    },
  };
}

test('an empty cart makes no request', async () => {
  const { client, calls } = fakeClient(() => ({ data: [], error: null }));
  const result = await createCartApi(client).checkAvailability([]);
  assert.deepEqual(result, { found: {}, incompleteCategories: [] });
  assert.equal(calls.length, 0);
});

test('the check sends exactly the four verified parameters, with no search and the largest page', async () => {
  const { client, calls } = fakeClient(() => ({ data: [rawRow(1)], error: null }));
  const result = await createCartApi(client).checkAvailability([line(1)]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'get_marketplace_products');
  assert.deepEqual(calls[0].args, { p_category_id: C1, p_search: null, p_limit: 50, p_offset: 0 });
  assert.equal(result.found[id(1)].name, 'Product 1');
  assert.equal(result.found[id(1)].farmName, 'Demo Test Farm');
});

test('a line without a category is searched with a null category', async () => {
  const { client, calls } = fakeClient(() => ({ data: [rawRow(1)], error: null }));
  await createCartApi(client).checkAvailability([line(1, '')]);
  assert.equal(calls[0].args.p_category_id, null);
});

test('the next page is requested with the next offset', async () => {
  const fullPage = Array.from({ length: 50 }, (_, index) => rawRow(index + 100));
  const { client, calls } = fakeClient((args) => ({ data: args.p_offset === 0 ? fullPage : [rawRow(1)], error: null }));
  const result = await createCartApi(client).checkAvailability([line(1)]);
  assert.deepEqual(calls.map((call) => call.args.p_offset), [0, 50]);
  assert.ok(result.found[id(1)]);
});

test('every category in the cart gets its own request', async () => {
  const { client, calls } = fakeClient((args) => ({ data: [rawRow(args.p_category_id === C1 ? 1 : 2, args.p_category_id)], error: null }));
  const result = await createCartApi(client).checkAvailability([line(1, C1), line(2, C2)]);
  assert.deepEqual(calls.map((call) => call.args.p_category_id), [C1, C2]);
  assert.deepEqual(Object.keys(result.found).sort(), [id(1), id(2)]);
});

test('a product the database does not return is reported as not found', async () => {
  const { client } = fakeClient(() => ({ data: [], error: null }));
  const result = await createCartApi(client).checkAvailability([line(1)]);
  assert.deepEqual(result, { found: {}, incompleteCategories: [] });
});

test('a database error is thrown unchanged so the page can show it', async () => {
  const error = { code: 'P0001', message: 'Only an active customer can browse the marketplace.' };
  const { client } = fakeClient(() => ({ data: null, error }));
  await assert.rejects(() => createCartApi(client).checkAvailability([line(1)]), (thrown) => thrown === error);
});

test('private fields in a returned row never reach the check result', async () => {
  const leaky = { ...rawRow(1), farm_location: 'Secret Road', phone: '0917' };
  const { client } = fakeClient(() => ({ data: [leaky], error: null }));
  const result = await createCartApi(client).checkAvailability([line(1)]);
  assert.equal(JSON.stringify(result).includes('Secret Road') || JSON.stringify(result).includes('0917'), false);
});
