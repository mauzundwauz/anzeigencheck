import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { supabasePublicConfig } from "./config";

/**
 * Refreshes the Supabase session and writes renewed cookies onto the given
 * response (from next-intl). Pattern from the KUPPLR base: nothing may run
 * between createServerClient and getUser().
 */
export async function updateSession(request: NextRequest, response: NextResponse) {
  const cfg = supabasePublicConfig();
  if (!cfg) return response;
  // Signed-out visitors carry no auth cookie: skip the round trip to Supabase.
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;

  const supabase = createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}
