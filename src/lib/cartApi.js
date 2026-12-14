// The cart's availability check, written so that the Supabase client is PASSED IN
// (the same pattern as marketplaceApi.js), so tests can use a fake client.
import { normalizeProduct } from './marketplace.js';
import { scanCart } from './cartCheck.js';

export function createCartApi(client) {
  // One page of the marketplace list, using the existing database function (no search, one category).
  async function fetchPage({ categoryId, limit, offset }) {
    const { data, error } = await client.rpc('get_marketplace_products', {
      p_category_id: categoryId || null,
      p_search: null,
      p_limit: limit,
      p_offset: offset,
    });
    if (error) {
      throw error;
    }
    return (data || []).map(normalizeProduct);
  }

  // Looks up every cart product. An empty cart makes no request.
  async function checkAvailability(lines) {
    if (!lines || lines.length === 0) {
      return { found: {}, incompleteCategories: [] };
    }
    return scanCart(lines, fetchPage);
  }

  return { checkAvailability };
}
