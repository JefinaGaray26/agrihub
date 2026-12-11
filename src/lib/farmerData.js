// Every Supabase call used by the Farmer module lives in this file,
// so the pages only deal with screens and forms.
// Each function throws the Supabase error if something fails, and returns the data if it works.
// Security note: these calls run as the logged-in user. Row Level Security in the
// database decides which rows a farmer can see or change.
import { supabase } from './supabaseClient.js';
import { toAdjustmentArgs, toCorrectionArgs, toVoidArgs } from './validators.js';

function unwrap({ data, error }) {
  if (error) {
    throw error;
  }
  return data;
}

// A one-to-one link can come back as an object or as a one-item list. This handles both.
export function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

const PRODUCT_COLUMNS =
  'id, name, description, unit, price_per_unit, is_listed, category_id, categories(name), inventory(quantity_available, low_stock_threshold)';

// ----- Categories (read-only for farmers) -----
export async function listCategories() {
  return unwrap(await supabase.from('categories').select('id, name').order('name'));
}

// ----- Products -----
export async function listMyProducts() {
  return unwrap(await supabase.from('products').select(PRODUCT_COLUMNS).order('name'));
}

export async function getMyProduct(id) {
  return unwrap(await supabase.from('products').select(PRODUCT_COLUMNS).eq('id', id).maybeSingle());
}

// The database trigger creates the matching inventory row (stock 0) automatically.
export async function createProduct(farmerId, payload) {
  return unwrap(
    await supabase
      .from('products')
      .insert({ ...payload, farmer_id: farmerId })
      .select('id')
      .single(),
  );
}

// Only the safe columns are ever sent. farmer_id is never part of an update.
export async function updateMyProduct(id, payload) {
  const data = unwrap(await supabase.from('products').update(payload).eq('id', id).select('id').maybeSingle());
  if (!data) {
    throw new Error('Your changes were not saved. The product may no longer exist.');
  }
  return data;
}

export async function setProductListed(id, isListed) {
  return updateMyProduct(id, { is_listed: isListed });
}

// The database refuses to delete a product that has harvest, stock or order history.
export async function deleteProduct(id) {
  const rows = unwrap(await supabase.from('products').delete().eq('id', id).select('id'));
  if (!rows || rows.length === 0) {
    throw new Error('The product was not deleted. It may no longer exist.');
  }
}

// ----- Harvests (Batch B) -----
// "products!inner" joins each harvest to its product, and the filter on products.farmer_id
// keeps only this farmer's harvests (Row Level Security enforces the same rule in the database).
const HARVEST_COLUMNS =
  'id, product_id, harvest_date, quantity, location, quality_grade, notes, status, voided_at, void_reason, created_at, products!inner(name, unit, farmer_id)';

// The farmer's own products, for the product dropdown on the harvest form.
export async function listMyProductsForSelect(farmerId) {
  return unwrap(
    await supabase.from('products').select('id, name, unit').eq('farmer_id', farmerId).order('name'),
  );
}

// "limit" is optional: the dashboard asks for only the newest few.
export async function listMyHarvests(farmerId, limit) {
  let query = supabase
    .from('harvest_records')
    .select(HARVEST_COLUMNS)
    .eq('products.farmer_id', farmerId)
    .order('harvest_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (limit) {
    query = query.limit(limit);
  }
  return unwrap(await query);
}

export async function getMyHarvest(id, farmerId) {
  return unwrap(
    await supabase
      .from('harvest_records')
      .select(HARVEST_COLUMNS)
      .eq('id', id)
      .eq('products.farmer_id', farmerId)
      .maybeSingle(),
  );
}

// A database trigger writes the "harvest_in" stock movement and raises the stock.
// This function never touches inventory or stock_movements.
export async function createHarvest(payload) {
  return unwrap(await supabase.from('harvest_records').insert(payload).select('id').single());
}

// Only date, location, grade and notes (see toHarvestDetailsPayload).
export async function updateHarvestDetails(id, payload) {
  const data = unwrap(
    await supabase.from('harvest_records').update(payload).eq('id', id).select('id').maybeSingle(),
  );
  if (!data) {
    throw new Error('Your changes were not saved. The harvest may no longer exist.');
  }
  return data;
}

// The database function checks ownership, status, the reason and the stock, then writes the ledger.
// Any error it raises is thrown here, so the caller can show the real message.
export async function correctHarvestQuantity(harvestId, newQuantity, reason) {
  const { error } = await supabase.rpc(
    'correct_harvest_quantity',
    toCorrectionArgs(harvestId, newQuantity, reason),
  );
  if (error) {
    throw error;
  }
}

export async function voidHarvest(harvestId, reason) {
  const { error } = await supabase.rpc('void_harvest', toVoidArgs(harvestId, reason));
  if (error) {
    throw error;
  }
}

// ----- Inventory, stock history and manual adjustment (Batch C) -----
// IMPORTANT: stock quantities are never written from the frontend. The only stock-changing
// calls in this app are harvests (database trigger), the harvest RPCs, and manual_stock_adjustment.

const INVENTORY_COLUMNS =
  'product_id, quantity_available, low_stock_threshold, updated_at, products!inner(id, name, unit, category_id, farmer_id, categories(name))';

export async function listMyInventory(farmerId) {
  return unwrap(
    await supabase.from('inventory').select(INVENTORY_COLUMNS).eq('products.farmer_id', farmerId),
  );
}

// Updates ONLY low_stock_threshold. The payload must come from toThresholdPayload();
// anything else (especially quantity_available) is refused here before it reaches the database.
export async function updateLowStockThreshold(productId, payload) {
  const keys = Object.keys(payload);
  if (keys.length !== 1 || keys[0] !== 'low_stock_threshold') {
    throw new Error('Only the low-stock threshold can be updated here.');
  }
  const data = unwrap(
    await supabase.from('inventory').update(payload).eq('product_id', productId).select('product_id').maybeSingle(),
  );
  if (!data) {
    throw new Error('Your change was not saved. The product may no longer exist.');
  }
  return data;
}

const MOVEMENT_COLUMNS =
  'id, product_id, movement_type, quantity_change, harvest_id, order_id, note, created_at, products!inner(name, unit, farmer_id)';

// One page of this farmer's stock movements, newest first. Returns { rows, count }.
// "page" starts at 0. Filters are optional.
export async function listMyStockMovements(farmerId, { productId = '', movementType = '', page = 0, pageSize = 25 } = {}) {
  let query = supabase
    .from('stock_movements')
    .select(MOVEMENT_COLUMNS, { count: 'exact' })
    .eq('products.farmer_id', farmerId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(page * pageSize, page * pageSize + pageSize - 1);
  if (productId) {
    query = query.eq('product_id', productId);
  }
  if (movementType) {
    query = query.eq('movement_type', movementType);
  }
  const { data, error, count } = await query;
  if (error) {
    throw error;
  }
  return { rows: data || [], count: count || 0 };
}

// The database function checks the owner, the role, the note and that stock stays at zero or more,
// then writes a "manual_adjustment" movement. A trigger changes the inventory.
// "values" = { productId, direction: 'add' | 'subtract', quantity, note } (see toAdjustmentArgs).
export async function manualStockAdjustment(values) {
  const { error } = await supabase.rpc('manual_stock_adjustment', toAdjustmentArgs(values));
  if (error) {
    throw error;
  }
}
