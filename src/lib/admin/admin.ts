import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Admin area (0003_admin). All calls run as the signed-in person; every
 * function checks the admins table in the database and raises otherwise.
 */

export type UserFilter = "all" | "pro" | "paid" | "gift";
export const USER_FILTERS: readonly UserFilter[] = ["all", "pro", "paid", "gift"];
export const PAGE_SIZE = 50;

export type Overview = {
  usersTotal: number;
  usersNew7d: number;
  proPaid: number;
  proGift: number;
  pastDue: number;
  devicesLinked: number;
  checksToday: number;
  aiToday: number;
  linksToday: number;
  refusedToday: number;
  activeDevicesToday: number;
};

export type DayRow = { day: string; checks: number; ai: number; links: number; refused: number; devices: number };

export type AdminUser = {
  id: string;
  email: string;
  createdAt: string | null;
  lastSignInAt: string | null;
  plan: "free" | "pro";
  proSource: "stripe" | "gift" | null;
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
  giftUntil: string | null;
  giftNote: string | null;
  devices: number;
  checksToday: number;
};

export type LogEntry = {
  at: string;
  action: string;
  adminEmail: string | null;
  targetEmail: string | null;
  until: string | null;
  note: string | null;
  /** Fake-shop list changes (0005): how many domains, from which source, or the removed domain. */
  count: number;
  source: string | null;
  domain: string | null;
  /** Daily feed import (0006). */
  added: number;
  removed: number;
  total: number;
};

type Row = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0) || 0);
const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);

async function rpc(db: SupabaseClient, fn: string, args?: Record<string, unknown>): Promise<Row[]> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  if (data == null) return [];
  return (Array.isArray(data) ? data : [data]) as Row[];
}

export async function loadOverview(db: SupabaseClient): Promise<Overview> {
  const [r = {}] = await rpc(db, "anzeigencheck_admin_overview");
  return {
    usersTotal: num(r.users_total),
    usersNew7d: num(r.users_new_7d),
    proPaid: num(r.pro_paid),
    proGift: num(r.pro_gift),
    pastDue: num(r.past_due),
    devicesLinked: num(r.devices_linked),
    checksToday: num(r.checks_today),
    aiToday: num(r.ai_today),
    linksToday: num(r.links_today),
    refusedToday: num(r.refused_today),
    activeDevicesToday: num(r.active_devices_today),
  };
}

/** Last `days` days, oldest first, days without any use filled with zeros. */
export async function loadDaily(db: SupabaseClient, days: number, today = new Date()): Promise<DayRow[]> {
  const rows = await rpc(db, "anzeigencheck_admin_daily", { p_days: days });
  return fillDays(rows, days, today);
}

export function fillDays(rows: Row[], days: number, today: Date): DayRow[] {
  const byDay = new Map<string, DayRow>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    byDay.set(key, { day: key, checks: 0, ai: 0, links: 0, refused: 0, devices: 0 });
  }
  for (const r of rows) {
    const entry = byDay.get(String(r.day).slice(0, 10));
    if (!entry) continue;
    const allowed = num(r.allowed);
    if (r.kind === "check") {
      entry.checks += allowed;
      entry.devices += num(r.devices);
    } else if (r.kind === "ai") entry.ai += allowed;
    else if (r.kind === "links") entry.links += allowed;
    entry.refused += num(r.refused);
  }
  return [...byDay.values()];
}

export async function loadUsers(
  db: SupabaseClient,
  { query, filter, page }: { query: string; filter: UserFilter; page: number },
): Promise<{ users: AdminUser[]; total: number }> {
  const rows = await rpc(db, "anzeigencheck_admin_users", {
    p_query: query || null,
    p_filter: filter,
    p_limit: PAGE_SIZE,
    p_offset: page * PAGE_SIZE,
  });
  return {
    total: rows.length ? num(rows[0].total) : 0,
    users: rows.map((r) => ({
      id: String(r.user_id),
      email: String(r.email ?? ""),
      createdAt: str(r.created_at),
      lastSignInAt: str(r.last_sign_in_at),
      plan: r.plan === "pro" ? "pro" : "free",
      proSource: r.pro_source === "stripe" || r.pro_source === "gift" ? r.pro_source : null,
      subscriptionStatus: String(r.subscription_status ?? "none"),
      currentPeriodEnd: str(r.current_period_end),
      stripeCustomerId: str(r.stripe_customer_id),
      giftUntil: str(r.gift_until),
      giftNote: str(r.gift_note),
      devices: num(r.devices),
      checksToday: num(r.checks_today),
    })),
  };
}

export async function loadLog(db: SupabaseClient, limit = 20): Promise<LogEntry[]> {
  const rows = await rpc(db, "anzeigencheck_admin_log", { p_limit: limit });
  return rows.map((r) => {
    const detail = (r.detail && typeof r.detail === "object" ? r.detail : {}) as Row;
    return {
      at: String(r.at),
      action: String(r.action),
      adminEmail: str(r.admin_email),
      targetEmail: str(r.target_email),
      until: str(detail.until),
      note: str(detail.note),
      count: num(detail.count),
      source: str(detail.source),
      domain: str(detail.domain) ?? str(detail.first),
      added: num(detail.added),
      removed: num(detail.removed),
      total: num(detail.total),
    };
  });
}

/**
 * "YYYY-MM-DD" from the gift form → end of that day in German time (as an
 * ISO timestamp), so "bis 31.12." means the whole 31st. Empty → null (no end).
 */
export function giftEndOfDay(raw: string): string | null | "invalid" {
  if (!raw) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "invalid";
  const [y, m, d] = raw.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d, 12));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return "invalid";
  const offset = berlinOffsetMinutes(probe);
  return new Date(Date.UTC(y, m - 1, d, 23, 59, 59) - offset * 60_000).toISOString();
}

function berlinOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", timeZoneName: "shortOffset" }).formatToParts(at);
  const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+1";
  const match = /GMT([+-]\d+)(?::(\d+))?/.exec(name);
  if (!match) return 60;
  const hours = Number(match[1]);
  return hours * 60 + Math.sign(hours) * Number(match[2] ?? 0);
}

export type ShopRow = { domain: string; source: string; sourceUrl: string | null; listedOn: string | null; addedAt: string; kind: "fake" | "risky"; feed: string | null };

/** Fake-shop list for the admin page, newest first. */
export async function loadShops(db: SupabaseClient, query: string, limit = 200): Promise<{ shops: ShopRow[]; total: number }> {
  const rows = await rpc(db, "anzeigencheck_admin_shops", { p_query: query || null, p_limit: limit });
  return {
    total: rows.length ? num(rows[0].total) : 0,
    shops: rows.map((r) => ({
      domain: String(r.domain),
      source: String(r.source),
      sourceUrl: str(r.source_url),
      listedOn: str(r.listed_on),
      addedAt: String(r.added_at),
      kind: r.kind === "risky" ? "risky" : "fake",
      feed: str(r.feed),
    })),
  };
}

/** Domains an admin removed; imports skip them until the exclusion is lifted. */
export async function loadExclusions(db: SupabaseClient, limit = 100): Promise<{ domain: string; excludedAt: string }[]> {
  const rows = await rpc(db, "anzeigencheck_admin_shop_exclusions", { p_limit: limit });
  return rows.map((r) => ({ domain: String(r.domain), excludedAt: String(r.excluded_at) }));
}

/** Latest feed imports from the admin log (newest first). */
export async function loadFeedImports(db: SupabaseClient): Promise<LogEntry[]> {
  return (await loadLog(db, 100)).filter((l) => l.action === "feed_import").slice(0, 5);
}
