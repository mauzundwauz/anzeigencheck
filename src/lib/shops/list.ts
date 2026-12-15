import "server-only";
import { serviceClient } from "@/lib/supabase/service";
import { hashDomain, type FakeShop, type ShopListPayload, type ShopSource } from "./domain";

/**
 * The fake-shop list from Supabase (0005_fake_shops), cached in memory for a
 * few minutes per server instance. Without Supabase the list is empty and
 * nothing warns.
 */

const TTL_MS = 10 * 60_000;
let cache: { at: number; shops: FakeShop[] } | null = null;

export async function loadFakeShops(now = Date.now()): Promise<FakeShop[]> {
  if (cache && now - cache.at < TTL_MS) return cache.shops;
  const db = serviceClient();
  if (!db) return [];
  const { data, error } = await db.rpc("anzeigencheck_fake_shop_list");
  if (error) {
    console.warn("fake shops: list unavailable");
    return cache?.shops ?? [];
  }
  const rows = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  const shops = rows.map((r) => ({
    domain: String(r.domain),
    source: String(r.source),
    sourceUrl: typeof r.source_url === "string" ? r.source_url : null,
    listedOn: typeof r.listed_on === "string" ? r.listed_on : null,
    kind: r.kind === "risky" ? ("risky" as const) : ("fake" as const),
  }));
  cache = { at: now, shops };
  return shops;
}

/** Hashed list for the extension: no domain in clear text, sources once. */
export async function buildPayload(shops: FakeShop[], now = new Date()): Promise<ShopListPayload> {
  const sources: ShopSource[] = [];
  const index = new Map<string, number>();
  const entries: ShopListPayload["entries"] = [];
  for (const s of shops) {
    const kind = s.kind ?? "fake";
    const key = `${s.source}\n${s.sourceUrl ?? ""}\n${kind}`;
    let i = index.get(key);
    if (i === undefined) {
      i = sources.push({ name: s.source, url: s.sourceUrl, kind }) - 1;
      index.set(key, i);
    }
    entries.push([await hashDomain(s.domain), i, s.listedOn]);
  }
  return { version: 1, generatedAt: now.toISOString(), sources, entries };
}
