import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { customerIdOf, getStripe, periodEnd, stripeConfig, userIdOf } from "@/lib/billing/stripe";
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
 * against the raw body. Events to subscribe: checkout.session.completed and
 * customer.subscription.*.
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
  return NextResponse.json({ received: true });
}
