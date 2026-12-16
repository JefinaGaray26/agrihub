
import { supabase } from './supabaseClient.js';
import { createMarketplaceApi } from './marketplaceApi.js';
import { scanCart } from './cartCheck.js';

const { listMarketplaceProducts, listCategories } = createMarketplaceApi(supabase);

export { listMarketplaceProducts, listCategories };

export async function checkAvailability(lines) {
  return scanCart(lines, async ({ categoryId, limit, offset }) => {
    const page = Math.floor(offset / limit) + 1;

    const result = await listMarketplaceProducts(
      { categoryId, page },
      limit,
    );

    return result.products;
  });
}
