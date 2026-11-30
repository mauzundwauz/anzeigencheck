import "server-only";
import { createHmac } from "node:crypto";
import { serviceClient } from "@/lib/supabase/service";

/**
 * Daily check limit per device (free tier). The device id is a random UUID
 * from the extension; only its HMAC reaches the database (0001_check_usage).
 *
 * Without Supabase configuration (local dev) an in-memory counter is used.
 */

export type Plan = "free" | "pro";
export type UsageDecision = { allowed: boolean; used: number; remaining: number; limit: number };

export const FREE_CHECKS_PER_DAY = Number(process.env.FREE_CHECKS_PER_DAY ?? 3);
/** Pro is "unlimited" for people; this fair-use cap only stops abuse of the paid search API. */
export const PRO_CHECKS_PER_DAY = Number(process.env.PRO_CHECKS_PER_DAY ?? 100);

export function limitFor(plan: Plan): number {
  return plan === "pro" ? PRO_CHECKS_PER_DAY : FREE_CHECKS_PER_DAY;
}

function usageSecret(): string | null {
  return process.env.USAGE_HASH_SECRET || null;
}

/** HMAC of the device id as stored in the database, or null without configuration. */
export function deviceHash(deviceId: string): string | null {
  const secret = usageSecret();
  return secret ? hashDeviceId(deviceId, secret) : null;
}

/**
 * Plan of a device (0002: linked to an account with an active subscription).
 * Without database configuration every device is free.
 */
export async function devicePlan(deviceId: string): Promise<Plan> {
  const db = serviceClient();
  const hash = deviceHash(deviceId);
  if (!db || !hash) {
    if (process.env.NODE_ENV === "production") throw new Error("usage limit not configured");
    return "free";
  }
  const { data, error } = await db.rpc("anzeigencheck_device_plan", { p_device_hash: hash });
  if (error) throw new Error(`anzeigencheck_device_plan: ${error.message}`);
  return data === "pro" ? "pro" : "free";
}

export function hashDeviceId(deviceId: string, secret: string): string {
  return createHmac("sha256", secret).update(deviceId).digest("hex");
}


const memory = new Map<string, number>();
export function consumeInMemory(hash: string, limit: number, day = new Date().toISOString().slice(0, 10)): UsageDecision {
  const key = `${day}:${hash}`;
  const used = memory.get(key) ?? 0;
  if (used >= limit) return { allowed: false, used, remaining: 0, limit };
  memory.set(key, used + 1);
  return { allowed: true, used: used + 1, remaining: limit - used - 1, limit };
}

/** What a counter is for; 0003 keeps daily sums per kind for the admin page. */
export type UsageKind = "check" | "ai" | "links";

export async function consumeCheck(deviceId: string, limit = FREE_CHECKS_PER_DAY, kind: UsageKind = "check"): Promise<UsageDecision> {
  const secret = usageSecret();
  const db = serviceClient();
  if (!db || !secret) {
    if (process.env.NODE_ENV === "production") throw new Error("usage limit not configured");
    return consumeInMemory(hashDeviceId(deviceId, "dev"), limit);
  }

  const args = { p_device_hash: hashDeviceId(deviceId, secret), p_limit: limit };
  let { data, error } = await db.rpc("anzeigencheck_consume_check", { ...args, p_kind: kind });
  // database without 0003 yet: the 2-argument function from 0001 still works
  if (error?.code === "PGRST202") ({ data, error } = await db.rpc("anzeigencheck_consume_check", args));
  if (error) throw new Error(`anzeigencheck_consume_check: ${error.message}`);
  const row = (Array.isArray(data) ? data[0] : data) as { allowed: boolean; used: number; remaining: number } | undefined;
  if (!row) throw new Error("anzeigencheck_consume_check: empty result");
  return { ...row, limit };
}
