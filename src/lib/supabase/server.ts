import { createClient } from "@supabase/supabase-js";

type Env = {
  supabaseUrl?: string;
  supabaseServiceRoleKey?: string;
};

function getEnv(): Env {
  return {
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

/**
 * Supabase Admin client for server-side work (RPC + inserting embeddings).
 * Uses service role key to bypass RLS.
 */
export function createSupabaseAdminClient() {
  const { supabaseUrl, supabaseServiceRoleKey } = getEnv();

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
    },
  });
}

