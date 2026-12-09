import { createClient } from '@supabase/supabase-js';

// These two names come from your .env.local file (and from Vercel settings later).
// Only the PUBLISHABLE key is allowed in browser code. Row Level Security protects the data.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

// supabase is null when the variables are missing, so the app can show a clear message
// instead of a blank page.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;
