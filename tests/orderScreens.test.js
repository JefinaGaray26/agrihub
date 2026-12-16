// Source checks for the order screens (they confirm the wiring, not live database behaviour).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const orderData = readFileSync(new URL('../src/lib/orderData.js', import.meta.url), 'utf8');
const orderList = readFileSync(new URL('../src/components/OrderList.jsx', import.meta.url), 'utf8');
const dashboardData = readFileSync(new URL('../src/lib/dashboardData.js', import.meta.url), 'utf8');

test('the admin order list reads only names from profiles, never e-mail or phone', () => {
  const match = /fetchProfileNames[\s\S]*?\.select\('([^']+)'\)/.exec(orderData);
  assert.ok(match, 'fetchProfileNames must select explicit columns');
  assert.equal(match[1], 'id, full_name, farm_name');
});

test('administrators never call the delivery-contact or party functions', () => {
  assert.match(orderData, /if \(role !== 'admin' && data\?\.length\)/);
  assert.match(orderList, /role !== 'admin' && \(\s*<DeliveryContactSection/);
});

test('the order list shows the customer name for administrators', () => {
  assert.match(orderList, /order\.customerProfile\?\.full_name/);
  assert.match(orderList, /role === 'admin' && <th>Customer<\/th>/);
});

test('the dashboards only run SELECT reads', () => {
  assert.doesNotMatch(dashboardData, /\.(insert|update|upsert|delete)\(/);
  assert.doesNotMatch(dashboardData, /\.rpc\(/);
});
