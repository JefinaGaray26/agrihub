// Every Supabase call used by the Customer module lives here (see farmerData.js for the Farmer module).
// It connects the real Supabase client to the marketplace calls in marketplaceApi.js.
import { supabase } from './supabaseClient.js';
import { createMarketplaceApi } from './marketplaceApi.js';

export const { listMarketplaceProducts, listCategories } = createMarketplaceApi(supabase);
