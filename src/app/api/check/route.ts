import { NextResponse } from "next/server";
import { loadFakeShops } from "@/lib/shops/list";
import { runCheck } from "@/lib/check/run-check";
import { checkRequestSchema } from "@/lib/check/schema";
import type { CheckResult } from "@/lib/check/types";
import { consumeCheck, consumeMonth, devicePlan, limitFor, PRO_CHECKS_PER_MONTH, type Plan } from "@/lib/usage/limit";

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

  // Free: daily limit per device. Pro: daily brake per device, then the
  // account's monthly quota (0004), shared by all its devices.
  let usage: CheckResult["usage"];
  let plan: Plan;
  try {
    plan = await devicePlan(parsed.data.deviceId);
    const day = await consumeCheck(parsed.data.deviceId, limitFor(plan));
    if (!day.allowed) {
      return NextResponse.json({ error: "limit_reached", limit: day.limit, plan, period: "day" }, { status: 429 });
    }
    usage = { remaining: day.remaining, limit: day.limit, plan, period: "day" };
    if (plan === "pro") {
      // A failing monthly quota (e.g. 0004 not applied yet) must not lock out paying users:
      // the daily brake above still holds, so the check goes ahead and the error is logged.
      const month = await consumeMonth(parsed.data.deviceId, "check", PRO_CHECKS_PER_MONTH).catch((error: unknown) => {
        console.error("check: monthly quota unavailable", error instanceof Error ? error.message : error);
        return null;
      });
      if (month?.source === "pro" && !month.allowed) {
        return NextResponse.json({ error: "limit_reached", limit: month.limit, plan, period: "month" }, { status: 429 });
      }
      if (month?.source === "pro") usage = { remaining: month.remaining, limit: month.limit, plan, period: "month" };
    }
  } catch (error) {
    console.error("check: usage unavailable", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }

  const result = await runCheck(parsed.data.ad, {
    serpApiKey: process.env.SERPAPI_API_KEY,
    webRiskApiKey: process.env.WEB_RISK_API_KEY,
    fakeShops: await loadFakeShops(),
  });
  const response: CheckResult = { ...result, usage };
  return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
}
