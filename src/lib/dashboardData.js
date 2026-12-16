// Supabase reads for the Admin and Customer dashboards.
//
// Only tables and columns that the app ALREADY uses elsewhere are read here, and only with
// plain SELECT queries. Row Level Security decides what each signed-in user may see, so these
// queries never need elevated rights and never change any data.
//
//   Admin  : profiles (role, is_active)        - "Admin reads all profiles" policy in schema.sql
//            orders, order_items               - same columns as the Admin Orders page
//            products (is_listed)              - same column as the Farmer product list
//            inventory (quantity, threshold)   - same columns as the Farmer inventory page
//            harvest_records, delivery_zones, shipping_rates (counts only)
//   Customer: orders + order_items of the signed-in customer (same query as "My orders")
//            customer_addresses (count)
//
// Every figure is loaded separately, so one failing query shows "not available" for that
// figure only and never breaks the whole dashboard.
import { supabase } from './supabaseClient.js';
import { friendlyDbError } from './dbErrors.js';
import { fetchProfileNames } from './orderData.js';
import {
  newestOrders,
  summarizeInventory,
  summarizeOrders,
} from './dashboardStats.js';

// Orders are read newest first, up to this many. The dashboard says so if the limit is reached.
export const DASHBOARD_ORDER_LIMIT = 1000;
const INVENTORY_LIMIT = 5000;

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

// Runs one loader and never throws: { ok: true, value } or { ok: false, error }.
async function settle(loader) {
  try {
    return { ok: true, value: await loader() };
  } catch (error) {
    return { ok: false, error: friendlyDbError(error) };
  }
}

async function countRows(table, applyFilters = (query) => query) {
  const { count, error } = await applyFilters(
    requireClient().from(table).select('*', { count: 'exact', head: true }),
  );
  if (error) throw error;
  return count ?? 0;
}

const ORDER_SUMMARY_COLUMNS =
  'id, customer_id, farmer_id, status, payment_status, shipping_fee, created_at, order_items(quantity, unit_price)';

async function readOrders(applyFilters = (query) => query) {
  const { data, error } = await applyFilters(
    requireClient()
      .from('orders')
      .select(ORDER_SUMMARY_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(DASHBOARD_ORDER_LIMIT),
  );
  if (error) throw error;
  return data || [];
}

// ----- Administrator -----

export async function loadAdminDashboard({ recentCount = 5 } = {}) {
  const [
    farmers,
    customers,
    deactivated,
    products,
    listedProducts,
    inventory,
    harvests,
    zones,
    rates,
    orders,
  ] = await Promise.all([
    settle(() => countRows('profiles', (q) => q.eq('role', 'farmer').eq('is_active', true))),
    settle(() => countRows('profiles', (q) => q.eq('role', 'customer').eq('is_active', true))),
    settle(() => countRows('profiles', (q) => q.eq('is_active', false))),
    settle(() => countRows('products')),
    settle(() => countRows('products', (q) => q.eq('is_listed', true))),
    settle(async () => {
      const { data, error } = await requireClient()
        .from('inventory')
        .select('quantity_available, low_stock_threshold')
        .limit(INVENTORY_LIMIT);
      if (error) throw error;
      return summarizeInventory(data || []);
    }),
    settle(() => countRows('harvest_records')),
    settle(() => countRows('delivery_zones', (q) => q.eq('is_active', true))),
    settle(() => countRows('shipping_rates', (q) => q.eq('is_active', true))),
    settle(async () => {
      const rows = await readOrders();
      const recent = newestOrders(rows, recentCount);
      const names = await fetchProfileNames(
        recent.flatMap((order) => [order.customer_id, order.farmer_id]),
      ).catch(() => ({}));

      return {
        summary: summarizeOrders(rows),
        limited: rows.length >= DASHBOARD_ORDER_LIMIT,
        recent: recent.map((order) => ({
          ...order,
          customerName: names[order.customer_id]?.full_name || 'Customer',
          farmName:
            names[order.farmer_id]?.farm_name ||
            names[order.farmer_id]?.full_name ||
            'Farm',
        })),
      };
    }),
  ]);

  return {
    farmers,
    customers,
    deactivated,
    products,
    listedProducts,
    inventory,
    harvests,
    zones,
    rates,
    orders,
  };
}

// ----- Customer -----

export async function loadCustomerDashboard(customerId, { recentCount = 3 } = {}) {
  const [orders, addresses] = await Promise.all([
    settle(async () => {
      const rows = await readOrders((q) => q.eq('customer_id', customerId));
      return {
        summary: summarizeOrders(rows),
        limited: rows.length >= DASHBOARD_ORDER_LIMIT,
        recent: newestOrders(rows, recentCount),
      };
    }),
    settle(() => countRows('customer_addresses')),
  ]);

  return { orders, addresses };
}
