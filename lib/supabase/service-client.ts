import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

/** Service-role Supabase client for server-side scripts and API routes. */
export function createServiceClient() {
  return createClient(env.supabase.url(), env.supabase.serviceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
