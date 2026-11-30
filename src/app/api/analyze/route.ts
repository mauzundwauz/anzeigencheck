import { NextResponse } from "next/server";
import { analyze, AnalysisUnavailable } from "@/lib/ai/analyze";
import { analyzeRequestSchema } from "@/lib/ai/schema";
import { consumeCheck, devicePlan } from "@/lib/usage/limit";

export const runtime = "nodejs";
export const maxDuration = 30;

/** AI analyses per Pro device and day; each costs real money. */
const AI_CHECKS_PER_DAY = Number(process.env.AI_CHECKS_PER_DAY ?? 20);

/**
 * POST /api/analyze — AI analysis of a listing or chat, Pro only.
 * Body: AnalyzeRequest (texts redacted in the browser). Nothing is stored
 * or logged; only the daily counter for "<device>:ai" is incremented.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  let usage;
  try {
    if ((await devicePlan(parsed.data.deviceId)) !== "pro") {
      return NextResponse.json({ error: "pro_required" }, { status: 402 });
    }
    // separate counter: the HMAC of "<deviceId>:ai" never collides with the check counter
    usage = await consumeCheck(`${parsed.data.deviceId}:ai`, AI_CHECKS_PER_DAY, "ai");
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
  if (!usage.allowed) return NextResponse.json({ error: "limit_reached", limit: usage.limit }, { status: 429 });

  try {
    const result = await analyze(parsed.data);
    return NextResponse.json({ ...result, usage: { remaining: usage.remaining, limit: usage.limit } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AnalysisUnavailable) return NextResponse.json({ error: "unavailable" }, { status: 503 });
    throw error;
  }
}
