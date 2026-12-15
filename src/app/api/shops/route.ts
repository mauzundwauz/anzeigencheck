import { NextResponse } from "next/server";
import { buildPayload, loadFakeShops } from "@/lib/shops/list";

export const runtime = "nodejs";
export const revalidate = 0;

/**
 * GET /api/shops — the fake-shop list for the extension, as SHA-256 hashes of
 * the domains plus the source of each entry. The extension matches the shop
 * it is on locally, so no visited address is ever sent here. The same answer
 * goes to everyone, so the CDN caches it for an hour.
 */
export async function GET() {
  const payload = await buildPayload(await loadFakeShops());
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
