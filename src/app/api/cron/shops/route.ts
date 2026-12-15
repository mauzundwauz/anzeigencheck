import { NextResponse } from "next/server";
import { FEEDS, runFeeds } from "@/lib/shops/feeds";
import { serviceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * GET /api/cron/shops — daily import of the open shop lists (vercel.json
 * crons). Vercel sends "Authorization: Bearer $CRON_SECRET"; without the
 * secret configured the route refuses to run.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = serviceClient();
  if (!db) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const results = await runFeeds(FEEDS, async (feed, domains) => {
    const { data, error } = await db.rpc("anzeigencheck_import_feed", {
      p_feed: feed.key,
      p_source: feed.source,
      p_source_url: feed.sourceUrl,
      p_kind: feed.kind,
      p_domains: domains,
    });
    if (error) throw new Error(error.message);
    const row = (Array.isArray(data) ? data[0] : data) as { added?: number; removed?: number; total?: number } | null;
    return { added: row?.added ?? 0, removed: row?.removed ?? 0, total: row?.total ?? 0 };
  });
  for (const r of results) if (r.status === "error") console.warn(`feed ${r.key}: ${r.reason}`);
  return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } });
}
