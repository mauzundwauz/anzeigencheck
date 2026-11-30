import { NextResponse } from "next/server";
import { runCheck } from "@/lib/check/run-check";
import { checkRequestSchema } from "@/lib/check/schema";
import type { CheckResult } from "@/lib/check/types";
import { consumeCheck, devicePlan, limitFor, type Plan } from "@/lib/usage/limit";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * POST /api/check — called by the extension's service worker.
 * Body: { deviceId, ad: AdSnapshot }. Answers with a CheckResult.
 * Nothing from the request is stored or logged.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = checkRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  }

  let usage;
  let plan: Plan;
  try {
    plan = await devicePlan(parsed.data.deviceId);
    usage = await consumeCheck(parsed.data.deviceId, limitFor(plan));
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
  if (!usage.allowed) {
    return NextResponse.json({ error: "limit_reached", limit: usage.limit, plan }, { status: 429 });
  }

  const result = await runCheck(parsed.data.ad, {
    serpApiKey: process.env.SERPAPI_API_KEY,
    webRiskApiKey: process.env.WEB_RISK_API_KEY,
  });
  const response: CheckResult = { ...result, usage: { remaining: usage.remaining, limit: usage.limit, plan } };
  return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
}
