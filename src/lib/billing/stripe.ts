import "server-only";
import Stripe from "stripe";

/**
 * Stripe for the Pro subscription. Expected variables:
 *   STRIPE_SECRET_KEY      sk_test_… / sk_live_… (or a restricted rk_…)
 *   STRIPE_WEBHOOK_SECRET  whsec_… of the webhook /api/stripe/webhook
 *   STRIPE_PRICE_PRO       price_… of the monthly Pro price (4,99 € from 30.11.2026;
 *                          running subscriptions keep the price they started with)
 *   STRIPE_PRICE_AI_SINGLE price_… of the one-off single AI analysis (1,99 €), optional
 * The key prefix check comes from the KUPPLR base: anything that is not a
 * secret key counts as missing, so a publishable key pasted by mistake
 * fails loudly instead of half-working.
 */

export function sideOfKey(key: string): "test" | "live" | null {
  if (/^(sk|rk)_test_/.test(key)) return "test";
  if (/^(sk|rk)_live_/.test(key)) return "live";
  return null;
}

export function stripeConfig(): { key: string; price: string; creditPrice: string | null; webhookSecret: string | null } | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  const price = process.env.STRIPE_PRICE_PRO?.trim() ?? "";
  if (!sideOfKey(key) || !price.startsWith("price_")) return null;
  const credit = process.env.STRIPE_PRICE_AI_SINGLE?.trim() ?? "";
  return {
    key,
    price,
    creditPrice: credit.startsWith("price_") ? credit : null,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null,
  };
}

/** Metadata kind of a single-analysis purchase; the webhook grants credits for it (0004). */
export const CREDIT_KIND = "ai_credit";
/** Analyses per purchase; read back from metadata, so only 1–10 is accepted. */
export function creditsOf(meta: Stripe.Metadata | null | undefined): number | null {
  if (meta?.kind !== CREDIT_KIND) return null;
  const n = Number(meta.credits);
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
}

let stripe: Stripe | null = null;
export function getStripe(): Stripe | null {
  const cfg = stripeConfig();
  if (!cfg) return null;
  stripe ??= new Stripe(cfg.key);
  return stripe;
}

/** End of the current billing period: lives on the subscription items in current API versions. */
export function periodEnd(sub: Stripe.Subscription): string | null {
  const ends = sub.items.data.map((i) => i.current_period_end).filter((n): n is number => typeof n === "number");
  return ends.length ? new Date(Math.max(...ends) * 1000).toISOString() : null;
}

/** The user id we put on the checkout session and subscription. */
export function userIdOf(meta: Stripe.Metadata | null | undefined): string | null {
  const id = meta?.user_id;
  return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

export function customerIdOf(customer: string | Stripe.Customer | Stripe.DeletedCustomer | null): string | null {
  if (!customer) return null;
  return typeof customer === "string" ? customer : customer.id;
}
