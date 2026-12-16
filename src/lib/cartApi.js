// The cart's availability check, written so that the Supabase client is PASSED IN
// (the same pattern as marketplaceApi.js), so tests can use a fake client.
import { normalizeProduct } from './marketplace.js';
import { scanCart } from './cartCheck.js';

// This module sends the page size straight to the database function as p_limit, and that
// function accepts 1 to 50, so the largest page (50) is the right size here.
// (customerData.js, used by the cart screen, goes through toRpcParams(), which adds one extra
// row to detect a next page, so it scans with SCAN_PAGE_SIZE = 49 instead.)
const DIRECT_PAGE_SIZE = 50;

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
    return scanCart(lines, fetchPage, { pageSize: DIRECT_PAGE_SIZE });
  }

  return { checkAvailability };
}
