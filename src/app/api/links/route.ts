import { NextResponse } from "next/server";
import { linksRequestSchema } from "@/lib/check/schema";
import { checkLinks, normalizeLink } from "@/lib/check/webrisk";
import { consumeCheck } from "@/lib/usage/limit";

export const runtime = "nodejs";
export const maxDuration = 15;

/** Link checks per device and day; free, but each costs a Web Risk lookup. */
const LINK_CHECKS_PER_DAY = Number(process.env.LINK_CHECKS_PER_DAY ?? 30);

/**
 * POST /api/links — checks links from a chat against Google Web Risk.
 * Body: { deviceId, urls[] }. Links are normalised again here (no query, no
 * fragment, no own hosts). Nothing is stored or logged; only the daily
 * counter for "<device>:links" is incremented.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = linksRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const urls = [...new Set(parsed.data.urls.map(normalizeLink).filter((u): u is string => u !== null))];
  if (urls.length === 0) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const apiKey = process.env.WEB_RISK_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  let usage;
  try {
    usage = await consumeCheck(`${parsed.data.deviceId}:links`, LINK_CHECKS_PER_DAY, "links");
  } catch {
    console.warn("links: usage counter unavailable");
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
  if (!usage.allowed) return NextResponse.json({ error: "limit_reached", limit: usage.limit }, { status: 429 });

  const check = await checkLinks(urls, apiKey);
  if (check.status !== "ok") return NextResponse.json({ error: "unavailable" }, { status: 503 });
  return NextResponse.json({ dangerous: check.dangerous, checked: urls.length }, { headers: { "Cache-Control": "no-store" } });
}
