import "server-only";
import Stripe from "stripe";

/**
 * Stripe for the Pro subscription. Expected variables:
 *   STRIPE_SECRET_KEY      sk_test_… / sk_live_… (or a restricted rk_…)
 *   STRIPE_WEBHOOK_SECRET  whsec_… of the webhook /api/stripe/webhook
 *   STRIPE_PRICE_PRO       price_… of the monthly Pro price (3,99 €)
 * The key prefix check comes from the KUPPLR base: anything that is not a
 * secret key counts as missing, so a publishable key pasted by mistake
 * fails loudly instead of half-working.
 */

export function sideOfKey(key: string): "test" | "live" | null {
  if (/^(sk|rk)_test_/.test(key)) return "test";
  if (/^(sk|rk)_live_/.test(key)) return "live";
  return null;
}

export function stripeConfig(): { key: string; price: string; webhookSecret: string | null } | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  const price = process.env.STRIPE_PRICE_PRO?.trim() ?? "";
  if (!sideOfKey(key) || !price.startsWith("price_")) return null;
  return { key, price, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null };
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
