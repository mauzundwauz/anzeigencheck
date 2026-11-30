"use server";

import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { safeNext } from "@/lib/auth/session";
import { requestOrigin } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";
import { verifyHuman } from "@/lib/turnstile/verify";

export type LoginState = { sent?: boolean; error?: "email" | "failed" | "captcha" | "config" };

/**
 * Sends the sign-in link (magic link; also creates the account). Bot check
 * from the KUPPLR base: honeypot or a form sent faster than a person types
 * gets the same "sent" answer and no mail; Turnstile when configured.
 */
export async function sendLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: "email" };

  if (String(formData.get("website") ?? "").trim() !== "") return { sent: true };
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || null;
  const human = await verifyHuman(formData, ip);
  if (!human.ok) return human.reason === "bot" ? { sent: true } : { error: "captcha" };

  const supabase = await createClient();
  if (!supabase) return { error: "config" };

  const locale = await getLocale();
  const next = safeNext(String(formData.get("next") ?? "")) ?? `/${locale}/account`;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  return error ? { error: "failed" } : { sent: true };
}
