/**
 * Public Supabase settings for the web login. Accounts are optional: without
 * them the site still works (landing page, check API) and the login shows a
 * "not configured" note. The server-side counter (lib/usage) has its own
 * SUPABASE_URL fallback.
 */
export function supabasePublicConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}
