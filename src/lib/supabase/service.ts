import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * service_role client. Only for the encapsulated functions of 0001/0002
 * (consume_check, device_plan, link_device, sync_subscription) — never for
 * table access. Server-side only; the key must never reach the browser.
 */
let client: SupabaseClient | null = null;
export function serviceClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
