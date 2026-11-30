import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Account = {
  plan: "free" | "pro";
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
  devices: number;
  checksToday: number;
};

export type Device = { id: string; linkedAt: string; checksToday: number };

type AccountRow = {
  plan: string;
  subscription_status: string;
  current_period_end: string | null;
  stripe_customer_id: string | null;
  devices: number;
  checks_today: number;
};
type DeviceRow = { id: string; linked_at: string; checks_today: number };

/** The signed-in person's account via 0002 my_account (auth.uid()). */
export async function loadAccount(db: SupabaseClient): Promise<Account> {
  const { data, error } = await db.rpc("anzeigencheck_my_account");
  if (error) throw new Error(`anzeigencheck_my_account: ${error.message}`);
  const row = ((Array.isArray(data) ? data[0] : data) ?? null) as AccountRow | null;
  return {
    plan: row?.plan === "pro" ? "pro" : "free",
    subscriptionStatus: row?.subscription_status ?? "none",
    currentPeriodEnd: row?.current_period_end ?? null,
    stripeCustomerId: row?.stripe_customer_id ?? null,
    devices: row?.devices ?? 0,
    checksToday: row?.checks_today ?? 0,
  };
}

export async function loadDevices(db: SupabaseClient): Promise<Device[]> {
  const { data, error } = await db.rpc("anzeigencheck_my_devices");
  if (error) throw new Error(`anzeigencheck_my_devices: ${error.message}`);
  return ((data ?? []) as DeviceRow[]).map((d) => ({ id: d.id, linkedAt: d.linked_at, checksToday: d.checks_today }));
}
