import { NextResponse } from "next/server";
import { analyze, AnalysisUnavailable } from "@/lib/ai/analyze";
import { analyzeRequestSchema } from "@/lib/ai/schema";
import { consumeAi, consumeCheck, PRO_AI_PER_MONTH, refundAi } from "@/lib/usage/limit";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Brake: AI analyses per device and day; each costs real money. */
const AI_CHECKS_PER_DAY = Number(process.env.AI_CHECKS_PER_DAY ?? 20);

/**
 * POST /api/analyze — AI analysis of a listing or chat.
 * Allowed with Pro (monthly quota per account) or a bought single analysis
 * (credit), see 0004. Body: AnalyzeRequest (texts redacted in the browser).
 * Nothing is stored or logged; only counters change. A failed analysis gives
 * back what it used.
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
  const deviceId = parsed.data.deviceId;

  let decision;
  try {
    decision = await consumeAi(deviceId, PRO_AI_PER_MONTH);
    if (!decision.allowed) {
      if (decision.source === "pro") {
        return NextResponse.json({ error: "limit_reached", limit: PRO_AI_PER_MONTH, period: "month" }, { status: 429 });
      }
      return NextResponse.json({ error: "pro_required" }, { status: 402 });
    }
    // separate counter: the HMAC of "<deviceId>:ai" never collides with the check counter
    const day = await consumeCheck(`${deviceId}:ai`, AI_CHECKS_PER_DAY, "ai");
    if (!day.allowed) {
      await refundAi(deviceId, decision.source);
      return NextResponse.json({ error: "limit_reached", limit: day.limit, period: "day" }, { status: 429 });
    }
  } catch (error) {
    console.error("analyze: usage unavailable", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }

  const usage =
    decision.source === "pro"
      ? { remaining: decision.remaining, limit: PRO_AI_PER_MONTH, period: "month", source: "pro", credits: decision.credits }
      : { remaining: decision.credits, limit: decision.credits, period: "credits", source: "credit", credits: decision.credits };
  try {
    const result = await analyze(parsed.data);
    return NextResponse.json({ ...result, usage }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await refundAi(deviceId, decision.source).catch(() => undefined);
    if (error instanceof AnalysisUnavailable) return NextResponse.json({ error: "unavailable" }, { status: 503 });
    throw error;
  }
}
