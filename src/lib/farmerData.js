// Every Supabase call used by the Farmer module lives in this file,
// so the pages only deal with screens and forms.
// Each function throws the Supabase error if something fails, and returns the data if it works.
// Security note: these calls run as the logged-in user. Row Level Security in the
// database decides which rows a farmer can see or change.
import { supabase } from './supabaseClient.js';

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
