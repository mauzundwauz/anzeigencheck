"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { giftEndOfDay } from "@/lib/admin/admin";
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
