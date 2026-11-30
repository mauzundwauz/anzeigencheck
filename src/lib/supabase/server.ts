import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicConfig } from "./config";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers,
 * acting as the signed-in person (cookie session, RLS applies).
 * Pattern from the KUPPLR base (lib/supabase/server.ts). Null when accounts
 * are not configured.
 */
export async function createClient() {
  const cfg = supabasePublicConfig();
  if (!cfg) return null;
  const cookieStore = await cookies();
  return createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component without cookie write access; the middleware refreshes the session.
        }
      },
    },
  });
}
