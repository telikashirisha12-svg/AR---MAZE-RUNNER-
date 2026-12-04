import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase Client Configuration.
 * Uses only public frontend environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).
 * Never place a service_role key in frontend code.
 */
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export const SUPABASE_CONFIG = {
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
  isConfigured: Boolean(supabaseUrl && supabaseAnonKey),
};

export const supabase: SupabaseClient | null = SUPABASE_CONFIG.isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
