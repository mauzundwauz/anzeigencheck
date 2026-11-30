import "server-only";
import { headers } from "next/headers";

/** Origin of the current request (Vercel sets x-forwarded-*). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Same-origin check for cookie-authenticated POSTs (CSRF). Browsers always
 * send Origin on cross-site POSTs; a missing header (curl) carries no cookie
 * of ours anyway.
 */
export async function sameOrigin(req: Request): Promise<boolean> {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  return origin === (await requestOrigin());
}
