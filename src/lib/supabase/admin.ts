import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { getServerEnv } from "@/lib/supabase/env";

/**
 * Privileged client for admin-only operations (create users, reset passwords).
 * NEVER import this into Client Components or expose the secret key.
 */
export function createAdminClient() {
  const env = getServerEnv();
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SECRET_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
