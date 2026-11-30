import { NextResponse } from "next/server";
import { loadAccount } from "@/lib/account/account";
import { getStripe, stripeConfig } from "@/lib/billing/stripe";
import { requestOrigin, sameOrigin } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * POST /api/billing/checkout (form from /account) → Stripe Checkout for Pro.
 * The user id travels as metadata, the webhook writes the result (0002).
 */
export async function POST(req: Request) {
  const origin = await requestOrigin();
  const form = await req.formData().catch(() => null);
  const locale = form?.get("locale") === "en" ? "en" : "de";
  if (!(await sameOrigin(req))) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const supabase = await createClient();
  const stripe = getStripe();
  const cfg = stripeConfig();
  if (!supabase || !stripe || !cfg) return NextResponse.redirect(`${origin}/${locale}/account?billing=unavailable`, 303);

  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(`${origin}/${locale}/login?next=/${locale}/account`, 303);

  const account = await loadAccount(supabase);
  if (account.plan === "pro") return NextResponse.redirect(`${origin}/${locale}/account`, 303);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: cfg.price, quantity: 1 }],
    client_reference_id: data.user.id,
    metadata: { user_id: data.user.id },
    subscription_data: { metadata: { user_id: data.user.id } },
    ...(account.stripeCustomerId ? { customer: account.stripeCustomerId } : { customer_email: data.user.email }),
    allow_promotion_codes: true,
    locale,
    success_url: `${origin}/${locale}/account?billing=success`,
    cancel_url: `${origin}/${locale}/account?billing=canceled`,
  });
  if (!session.url) return NextResponse.redirect(`${origin}/${locale}/account?billing=unavailable`, 303);
  return NextResponse.redirect(session.url, 303);
}
