import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Account = {
  plan: "free" | "pro";
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
  devices: number;
  checksToday: number;
  /** why the account is Pro: paid subscription or a gift from the admin page (0003) */
  proSource: "stripe" | "gift" | null;
  /** end of a running gift; null = without end date (or no gift) */
  giftUntil: string | null;
};

export type Device = { id: string; linkedAt: string; checksToday: number };

type AccountRow = {
  plan: string;
  subscription_status: string;
  current_period_end: string | null;
  stripe_customer_id: string | null;
  devices: number;
  checks_today: number;
  pro_source?: string | null;
  gift_until?: string | null;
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
    proSource: row?.pro_source === "stripe" || row?.pro_source === "gift" ? row.pro_source : null,
    giftUntil: row?.gift_until ?? null,
  };
}

export async function loadDevices(db: SupabaseClient): Promise<Device[]> {
  const { data, error } = await db.rpc("anzeigencheck_my_devices");
  if (error) throw new Error(`anzeigencheck_my_devices: ${error.message}`);
  return ((data ?? []) as DeviceRow[]).map((d) => ({ id: d.id, linkedAt: d.linked_at, checksToday: d.checks_today }));
}

/** Whether the signed-in person may open the admin page (0003 am_i_admin). */
export async function isAdmin(db: SupabaseClient): Promise<boolean> {
  const { data, error } = await db.rpc("anzeigencheck_am_i_admin");
  return !error && data === true;
}

export type Usage = { checksUsed: number; aiUsed: number; aiCredits: number };

/** This month's counters and bought analyses of the own account (0004 my_usage); null before 0004. */
export async function loadUsage(db: SupabaseClient): Promise<Usage | null> {
  const { data, error } = await db.rpc("anzeigencheck_my_usage");
  if (error) {
    // shows as "not available" on the page instead of a wrong 0; details in the Vercel logs
    console.error("account: my_usage failed", error.message);
    return null;
  }
  const row = ((Array.isArray(data) ? data[0] : data) ?? null) as { checks_used: number; ai_used: number; ai_credits: number } | null;
  return row ? { checksUsed: row.checks_used, aiUsed: row.ai_used, aiCredits: row.ai_credits } : null;
}
