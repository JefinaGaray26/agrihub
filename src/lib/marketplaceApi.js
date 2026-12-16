// The marketplace calls, written so that the Supabase client is PASSED IN.
// customerData.js passes in the real client. The automated tests pass in a fake one,
// which lets us check the exact parameters sent to the database without a real connection.
import { PAGE_SIZE, normalizeProduct, splitPage, toRpcParams } from './marketplace.js';

export function createMarketplaceApi(client) {
  // One page of marketplace products, found by the existing database function.
  // The database function decides who may call it, which products are shown, the order and the stock.
  async function listMarketplaceProducts(query, pageSize = PAGE_SIZE) {
    const { data, error } = await client.rpc('get_marketplace_products', toRpcParams(query, pageSize));
    if (error) {
      throw error;
    }
    const { rows, hasMore } = splitPage(data, pageSize);
    return { products: rows.map(normalizeProduct), hasMore };
  }

  // Categories for the filter dropdown.
  async function listCategories() {
    const { data, error } = await client.from('categories').select('id, name').order('name');
    if (error) {
      throw error;
    }
    return data || [];
  }

  return { listMarketplaceProducts, listCategories };
}
