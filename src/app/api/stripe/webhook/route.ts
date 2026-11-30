import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { creditsOf, customerIdOf, getStripe, periodEnd, stripeConfig, userIdOf } from "@/lib/billing/stripe";
import { sendOrderConfirmation } from "@/lib/legal/order-mail";
import { serviceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

const SUBSCRIPTION_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

/**
 * POST /api/stripe/webhook — Stripe reports subscription changes; we keep
 * only the status per account (0002 sync_subscription). Signature checked
 * against the raw body. Events to subscribe: checkout.session.completed,
 * checkout.session.async_payment_succeeded and customer.subscription.*.
 * One-off purchases of single AI analyses add credits (0004 grant_credits,
 * once per Checkout session).
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = stripeConfig()?.webhookSecret;
  const db = serviceClient();
  if (!stripe || !secret || !db) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing_signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  if (
    (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") &&
    event.data.object.mode === "payment"
  ) {
    const session = event.data.object;
    const credits = creditsOf(session.metadata);
    const buyer = userIdOf(session.metadata) ?? userIdOf({ user_id: session.client_reference_id ?? "" });
    // unpaid (e.g. bank transfer still running): async_payment_succeeded follows
    if (!credits || !buyer || session.payment_status !== "paid") return NextResponse.json({ received: true });
    const { data: granted, error } = await db.rpc("anzeigencheck_grant_credits", { p_user_id: buyer, p_session_id: session.id, p_credits: credits });
    if (error) return NextResponse.json({ error: "unavailable" }, { status: 500 });
    // granted is true only the first time per session: one confirmation per purchase
    if (granted === true) await confirmOrder(session, "single");
    return NextResponse.json({ received: true });
  }

  let subId: string;
  let userId: string | null = null;
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.mode !== "subscription" || !session.subscription) return NextResponse.json({ received: true });
    subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
    userId = userIdOf(session.metadata) ?? userIdOf({ user_id: session.client_reference_id ?? "" });
  } else if (SUBSCRIPTION_EVENTS.has(event.type)) {
    subId = (event.data.object as Stripe.Subscription).id;
  } else {
    return NextResponse.json({ received: true });
  }

  // Events can arrive out of order: always write the subscription's current state.
  let sub: Stripe.Subscription;
  try {
    sub = await stripe.subscriptions.retrieve(subId);
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }

  const { error } = await db.rpc("anzeigencheck_sync_subscription", {
    p_user_id: userId ?? userIdOf(sub.metadata),
    p_customer_id: customerIdOf(sub.customer),
    p_subscription_id: sub.id,
    p_status: sub.status,
    p_period_end: periodEnd(sub),
  });
  // 500 makes Stripe retry later; a database hiccup must not lose a payment.
  if (error) return NextResponse.json({ error: "unavailable" }, { status: 500 });
  if (event.type === "checkout.session.completed") await confirmOrder(event.data.object, "pro");
  return NextResponse.json({ received: true });
}

/** Contract confirmation by e-mail (§ 312f BGB); a failed mail must not make Stripe retry the event. */
async function confirmOrder(session: Stripe.Checkout.Session, kind: "pro" | "single"): Promise<void> {
  const to = session.customer_details?.email ?? session.customer_email;
  if (!to) return;
  await sendOrderConfirmation({
    to,
    kind,
    locale: session.metadata?.locale === "en" ? "en" : "de",
    amount: session.amount_total,
    currency: session.currency,
    at: new Date(session.created * 1000),
    ref: session.id.slice(-12).toUpperCase(),
  });
}
