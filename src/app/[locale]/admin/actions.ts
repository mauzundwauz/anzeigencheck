"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { giftEndOfDay } from "@/lib/admin/admin";
import { parseDomainList, shopDomain } from "@/lib/shops/domain";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin actions. The database checks admin rights on every call
 * (anzeigencheck.require_admin), so these only pass the form on.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Back to the admin list with its search and filter; only ?query parts are taken over. */
function back(form: FormData, notice: string): string {
  const raw = String(form.get("back") ?? "");
  const params = new URLSearchParams(raw.startsWith("?") ? raw.slice(1) : "");
  params.set("notice", notice);
  params.delete("_");
  return `/admin?${params.toString()}`;
}

async function done(form: FormData, notice: string): Promise<never> {
  redirect({ href: back(form, notice), locale: await getLocale() });
  throw new Error("unreachable");
}

export async function giftPro(form: FormData) {
  const userId = String(form.get("userId") ?? "");
  const until = giftEndOfDay(String(form.get("until") ?? "").trim());
  const note = String(form.get("note") ?? "").trim().slice(0, 200);
  if (!UUID.test(userId) || until === "invalid") return done(form, "invalid");
  if (until && new Date(until) <= new Date()) return done(form, "past");

  const supabase = await createClient();
  if (!supabase) return done(form, "error");
  const { error } = await supabase.rpc("anzeigencheck_admin_gift_pro", { p_user_id: userId, p_until: until, p_note: note || null });
  return done(form, error ? "error" : "gifted");
}

export async function revokePro(form: FormData) {
  const userId = String(form.get("userId") ?? "");
  if (!UUID.test(userId)) return done(form, "invalid");

  const supabase = await createClient();
  if (!supabase) return done(form, "error");
  const { error } = await supabase.rpc("anzeigencheck_admin_revoke_pro", { p_user_id: userId });
  return done(form, error ? "error" : "revoked");
}

async function shopsDone(notice: string, extra?: Record<string, string>): Promise<never> {
  const params = new URLSearchParams({ notice, ...extra });
  redirect({ href: `/admin/shops?${params.toString()}`, locale: await getLocale() });
  throw new Error("unreachable");
}

/** Adds the pasted domains with their source. Invalid lines are reported, valid ones are still added. */
export async function addShops(form: FormData) {
  const { domains, invalid } = parseDomainList(String(form.get("domains") ?? ""));
  const source = String(form.get("source") ?? "").trim();
  const sourceUrl = String(form.get("sourceUrl") ?? "").trim();
  const listedOn = String(form.get("listedOn") ?? "").trim();
  if (domains.length === 0 || domains.length > 5000 || !source || source.length > 100) return shopsDone("shop_invalid");
  if (sourceUrl && !/^https:\/\/\S{4,490}$/.test(sourceUrl)) return shopsDone("shop_invalid");
  if (listedOn && !/^\d{4}-\d{2}-\d{2}$/.test(listedOn)) return shopsDone("shop_invalid");

  const supabase = await createClient();
  if (!supabase) return shopsDone("error");
  const { data, error } = await supabase.rpc("anzeigencheck_admin_shop_add", {
    p_domains: domains,
    p_source: source,
    p_source_url: sourceUrl || null,
    p_listed_on: listedOn || null,
  });
  if (error) return shopsDone("error");
  return shopsDone("shop_added", { count: String(data ?? domains.length), skipped: invalid.slice(0, 20).join(" ") });
}

export async function removeShop(form: FormData) {
  const domain = shopDomain(String(form.get("domain") ?? ""));
  if (!domain) return shopsDone("shop_invalid");
  const supabase = await createClient();
  if (!supabase) return shopsDone("error");
  const { error } = await supabase.rpc("anzeigencheck_admin_shop_remove", { p_domain: domain });
  return shopsDone(error ? "error" : "shop_removed");
}

export async function unexcludeShop(form: FormData) {
  const domain = shopDomain(String(form.get("domain") ?? ""));
  if (!domain) return shopsDone("shop_invalid");
  const supabase = await createClient();
  if (!supabase) return shopsDone("error");
  const { error } = await supabase.rpc("anzeigencheck_admin_shop_unexclude", { p_domain: domain });
  return shopsDone(error ? "error" : "shop_unexcluded");
}
