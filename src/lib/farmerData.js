
 // Every Supabase call used by the Farmer module lives in this file.
import { supabase } from './supabaseClient.js';
import { toAdjustmentArgs, toCorrectionArgs, toVoidArgs } from './validators.js';

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// A one-to-one link can come back as an object or as a one-item list.
export function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

const PRODUCT_COLUMNS =
  'id, name, description, unit, price_per_unit, is_listed, category_id, image_url, categories(name), inventory(quantity_available, low_stock_threshold)';

// ----- Product image storage -----

const PRODUCT_IMAGE_BUCKET = 'product-images';
const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_PRODUCT_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function uploadProductImage(farmerId, file) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!farmerId) throw new Error('Your farmer account could not be identified.');
  if (!file) throw new Error('Please choose an image first.');

  const extension = ALLOWED_PRODUCT_IMAGE_TYPES[file.type];

  if (!extension) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }

  if (file.size > MAX_PRODUCT_IMAGE_SIZE) {
    throw new Error('Image must not exceed 5 MB.');
  }

  const fileName = `${crypto.randomUUID()}.${extension}`;
  const filePath = `${farmerId}/${fileName}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error('The image was uploaded, but its public URL could not be generated.');
  }

  return data.publicUrl;
}

// ----- Categories -----

export async function listCategories() {
  return unwrap(
    await supabase.from('categories').select('id, name').order('name'),
  );
}

// ----- Products -----

export async function listMyProducts() {
  return unwrap(
    await supabase.from('products').select(PRODUCT_COLUMNS).order('name'),
  );
}

export async function getMyProduct(id) {
  return unwrap(
    await supabase.from('products').select(PRODUCT_COLUMNS).eq('id', id).maybeSingle(),
  );
}

export async function createProduct(farmerId, payload) {
  return unwrap(
    await supabase
      .from('products')
      .insert({ ...payload, farmer_id: farmerId })
      .select('id')
      .single(),
  );
}

// Bulk creation: maximum 25 products per request.
// Existing RLS policies and database triggers remain responsible for security and inventory creation.
export async function createProductsBulk(farmerId, products) {
  if (!farmerId) {
    throw new Error('Your farmer account could not be identified.');
  }

  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('No products were provided.');
  }

  if (products.length > 25) {
    throw new Error('You can add a maximum of 25 products per batch.');
  }

  const rows = products.map((product) => ({
    ...product,
    farmer_id: farmerId,
  }));

  return unwrap(
    await supabase
      .from('products')
      .insert(rows)
      .select('id, name'),
  );
}

// Only safe columns are sent. farmer_id is never part of an update.
export async function updateMyProduct(id, payload) {
  const data = unwrap(
    await supabase.from('products').update(payload).eq('id', id).select('id').maybeSingle(),
  );

  if (!data) {
    throw new Error('Your changes were not saved. The product may no longer exist.');
  }

  return data;
}

export async function setProductListed(id, isListed) {
  return updateMyProduct(id, { is_listed: isListed });
}

export async function deleteProduct(id) {
  const rows = unwrap(
    await supabase.from('products').delete().eq('id', id).select('id'),
  );

  if (!rows || rows.length === 0) {
    throw new Error('The product was not deleted. It may no longer exist.');
  }
}

// ----- Harvests (Batch B) -----

const HARVEST_COLUMNS =
  'id, product_id, harvest_date, quantity, location, quality_grade, notes, status, voided_at, void_reason, created_at, products!inner(name, unit, farmer_id)';

export async function listMyProductsForSelect(farmerId) {
  return unwrap(
    await supabase
      .from('products')
      .select('id, name, unit')
      .eq('farmer_id', farmerId)
      .order('name'),
  );
}

export async function listMyHarvests(farmerId, limit) {
  let query = supabase
    .from('harvest_records')
    .select(HARVEST_COLUMNS)
    .eq('products.farmer_id', farmerId)
    .order('harvest_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (limit) query = query.limit(limit);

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

export async function createHarvest(payload) {
  return unwrap(
    await supabase.from('harvest_records').insert(payload).select('id').single(),
  );
}

export async function updateHarvestDetails(id, payload) {
  const data = unwrap(
    await supabase
      .from('harvest_records')
      .update(payload)
      .eq('id', id)
      .select('id')
      .maybeSingle(),
  );

  if (!data) {
    throw new Error('Your changes were not saved. The harvest may no longer exist.');
  }

  return data;
}

export async function correctHarvestQuantity(harvestId, newQuantity, reason) {
  const { error } = await supabase.rpc(
    'correct_harvest_quantity',
    toCorrectionArgs(harvestId, newQuantity, reason),
  );

  if (error) throw error;
}

export async function voidHarvest(harvestId, reason) {
  const { error } = await supabase.rpc(
    'void_harvest',
    toVoidArgs(harvestId, reason),
  );

  if (error) throw error;
}

// ----- Inventory, stock history and manual adjustment (Batch C) -----

const INVENTORY_COLUMNS =
  'product_id, quantity_available, low_stock_threshold, updated_at, products!inner(id, name, unit, category_id, farmer_id, categories(name))';

export async function listMyInventory(farmerId) {
  return unwrap(
    await supabase
      .from('inventory')
      .select(INVENTORY_COLUMNS)
      .eq('products.farmer_id', farmerId),
  );
}

export async function updateLowStockThreshold(productId, payload) {
  const keys = Object.keys(payload);

  if (keys.length !== 1 || keys[0] !== 'low_stock_threshold') {
    throw new Error('Only the low-stock threshold can be updated here.');
  }

  const data = unwrap(
    await supabase
      .from('inventory')
      .update(payload)
      .eq('product_id', productId)
      .select('product_id')
      .maybeSingle(),
  );

  if (!data) {
    throw new Error('Your change was not saved. The product may no longer exist.');
  }

  return data;
}

const MOVEMENT_COLUMNS =
  'id, product_id, movement_type, quantity_change, harvest_id, order_id, note, created_at, products!inner(name, unit, farmer_id)';

export async function listMyStockMovements(
  farmerId,
  { productId = '', movementType = '', page = 0, pageSize = 25 } = {},
) {
  let query = supabase
    .from('stock_movements')
    .select(MOVEMENT_COLUMNS, { count: 'exact' })
    .eq('products.farmer_id', farmerId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(page * pageSize, page * pageSize + pageSize - 1);

  if (productId) query = query.eq('product_id', productId);
  if (movementType) query = query.eq('movement_type', movementType);

  const { data, error, count } = await query;

  if (error) throw error;

  return { rows: data || [], count: count || 0 };
}

export async function manualStockAdjustment(values) {
  const { error } = await supabase.rpc(
    'manual_stock_adjustment',
    toAdjustmentArgs(values),
  );

  if (error) throw error;
}
