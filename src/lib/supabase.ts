import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidSupabaseHttpsUrl(value: string): boolean {
  if (!value || value.includes('your-project-ref')) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  isValidSupabaseHttpsUrl(rawUrl) &&
  rawAnonKey.length > 20 &&
  !rawAnonKey.includes('your-public-anon-key');

export const supabaseUrl = isSupabaseConfigured ? rawUrl.replace(/\/+$/, '') : '';
export const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : '';

/**
 * Singleton Supabase client strictly initialized with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
 * When unconfigured (fresh clone prior to .env setup), uses an inert placeholder domain without throwing
 * on module import so the Setup Guide banner can render gracefully.
 */
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://unconfigured.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'public-anon-placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'krh_auth_session',
    },
  }
);
