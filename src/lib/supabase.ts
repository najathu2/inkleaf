import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The publishable key is meant to live in browser code: it only allows what the project's rules allow.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://mphgujdzgnluqkpsilao.supabase.co';
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_2FsoLShUKZtHbEL051EqKg_GajoGhg7';

let client: SupabaseClient | undefined;

export function supabase(): SupabaseClient {
  client ??= createClient(URL, KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'inkleaf-auth' },
  });
  return client;
}
