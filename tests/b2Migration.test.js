import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sql = readFileSync(new URL('../supabase/migrations/20261212_m3_batch_b2.sql', import.meta.url), 'utf8');
const orderData = readFileSync(new URL('../src/lib/orderData.js', import.meta.url), 'utf8');
const orderList = readFileSync(new URL('../src/components/OrderList.jsx', import.meta.url), 'utf8');

test('B2 migration is additive and does not recreate the M3 base tables', () => {
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.customer_addresses/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.farmer_locations/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.delivery_zones/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.shipping_rates/i);
  assert.doesNotMatch(sql, /CREATE TABLE\s+public\.orders\s*\(/i);
  assert.doesNotMatch(sql, /DROP TABLE\s+public\.(orders|order_items|stock_movements)/i);
});

test('B2 migration adds address and shipping snapshots to orders', () => {
  assert.match(sql, /delivery_address_snapshot\s+jsonb/i);
  assert.match(sql, /delivery_zone_id\s+uuid/i);
  assert.match(sql, /shipping_fee\s+numeric\(12,2\)/i);
  assert.match(sql, /checkout_request_id\s+uuid/i);
  assert.match(sql, /orders_checkout_request_farmer_idx/i);
});

test('B2 checkout is transactional, server-priced, multi-farmer and idempotent', () => {
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.checkout_orders/i);
  assert.match(sql, /SECURITY DEFINER\s+SET search_path = ''/i);
  assert.match(sql, /FOR UPDATE OF p, i/i);
  assert.match(sql, /Shipping is not configured for one or more farms/i);
  assert.match(sql, /checkout_request_id = p_checkout_request_id/i);
  assert.match(sql, /pg_advisory_xact_lock/i);
  assert.match(sql, /p\.price_per_unit/i);
  assert.match(sql, /INSERT INTO public\.stock_movements/i);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.place_order\(jsonb, text, text\) FROM PUBLIC, anon, authenticated/i);
});

test('B2 protects customer and farmer data with RLS and admin-only delivery configuration', () => {
  for (const table of ['customer_addresses', 'farmer_locations', 'delivery_zones', 'shipping_rates']) {
    assert.match(sql, new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`, 'i'));
  }
  assert.match(sql, /customer_addresses_owner_select/i);
  assert.match(sql, /farmer_locations_owner_select/i);
  assert.match(sql, /delivery_zones_admin_all/i);
  assert.match(sql, /shipping_rates_admin_all/i);
});

test('B2 migration does not add online payment methods', () => {
  assert.doesNotMatch(sql, /gcash|paymaya|stripe|paypal/i);
});

test('B2 order snapshot does not expose recipient name or phone to farmer-readable order rows', () => {
  const snapshotStart = sql.indexOf('v_snapshot := jsonb_build_object(');
  const snapshotEnd = sql.indexOf(');', snapshotStart);
  assert.notEqual(snapshotStart, -1);
  assert.notEqual(snapshotEnd, -1);
  const snapshot = sql.slice(snapshotStart, snapshotEnd);
  assert.doesNotMatch(snapshot, /recipient_name|phone|label/i);
  assert.match(sql, /Buyer contact details remain behind[\s\S]*get_order_parties\(\)/i);
});


test('saved recipient contact is stored separately and only exposed through a status-gated RPC', () => {
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.order_delivery_contacts/i);
  assert.match(sql, /REVOKE ALL ON public\.order_delivery_contacts FROM PUBLIC, anon, authenticated/i);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.get_order_delivery_contacts\(p_order_ids uuid\[\]\)/i);
  assert.match(sql, /o\.status IN \('confirmed', 'preparing', 'out_for_delivery'\)/i);
  assert.match(sql, /INSERT INTO public\.order_delivery_contacts\(order_id, recipient_name, phone\)/i);
});


test('frontend loads and displays the saved recipient through the gated RPC', () => {
  assert.match(orderData, /get_order_delivery_contacts/);
  assert.match(orderData, /deliveryContact: deliveryContactsByOrder\[order\.id\]/);
  assert.match(orderList, /order\.deliveryContact\?\.recipient_name/);
  assert.match(orderList, /order\.deliveryContact\?\.phone/);
});
