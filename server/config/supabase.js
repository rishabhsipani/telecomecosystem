import { createClient } from '@supabase/supabase-js';

export function createSupabaseClients(env = process.env) {
  const url = env.SUPABASE_URL;
  const anonKey = env.SUPABASE_ANON_KEY;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = env.SUPABASE_STORAGE_BUCKET || 'ecosystem-media';

  if (!url || !anonKey || !serviceRoleKey) {
    return {
      configured: false,
      supabaseAdmin: null,
      supabasePublic: null,
      bucket,
    };
  }

  const supabaseAdmin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const supabasePublic = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    configured: true,
    supabaseAdmin,
    supabasePublic,
    bucket,
  };
}
