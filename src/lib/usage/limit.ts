import "server-only";
import { createHmac } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Daily check limit per device (free tier). The device id is a random UUID
 * from the extension; only its HMAC reaches the database (0001_check_usage).
 *
 * Without Supabase configuration (local dev) an in-memory counter is used.
 */

export type UsageDecision = { allowed: boolean; used: number; remaining: number; limit: number };

export const FREE_CHECKS_PER_DAY = Number(process.env.FREE_CHECKS_PER_DAY ?? 3);

export function hashDeviceId(deviceId: string, secret: string): string {
  return createHmac("sha256", secret).update(deviceId).digest("hex");
}

let client: SupabaseClient | null = null;
function serviceClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false } });
  return client;
}

const memory = new Map<string, number>();
export function consumeInMemory(hash: string, limit: number, day = new Date().toISOString().slice(0, 10)): UsageDecision {
  const key = `${day}:${hash}`;
  const used = memory.get(key) ?? 0;
  if (used >= limit) return { allowed: false, used, remaining: 0, limit };
  memory.set(key, used + 1);
  return { allowed: true, used: used + 1, remaining: limit - used - 1, limit };
}

export async function consumeCheck(deviceId: string, limit = FREE_CHECKS_PER_DAY): Promise<UsageDecision> {
  const secret = process.env.USAGE_HASH_SECRET;
  const db = serviceClient();
  if (!db || !secret) {
    if (process.env.NODE_ENV === "production") throw new Error("usage limit not configured");
    return consumeInMemory(hashDeviceId(deviceId, "dev"), limit);
  }

  const { data, error } = await db.rpc("anzeigencheck_consume_check", {
    p_device_hash: hashDeviceId(deviceId, secret),
    p_limit: limit,
  });
  if (error) throw new Error(`anzeigencheck_consume_check: ${error.message}`);
  const row = (Array.isArray(data) ? data[0] : data) as { allowed: boolean; used: number; remaining: number } | undefined;
  if (!row) throw new Error("anzeigencheck_consume_check: empty result");
  return { ...row, limit };
}
