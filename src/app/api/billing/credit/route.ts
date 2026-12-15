import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { loadAccount } from "@/lib/account/account";
import { CREDIT_KIND, getStripe, stripeConfig } from "@/lib/billing/stripe";
import { requestOrigin, sameOrigin } from "@/lib/http";
import { consentMetadata, hasConsent } from "@/lib/legal/consent";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * POST /api/billing/credit (form from /account) → Stripe Checkout for one
 * single AI analysis (one-off payment, no subscription). The webhook adds
 * the credit to the account (0004 grant_credits).
 */
export async function POST(req: Request) {
  const origin = await requestOrigin();
  const form = await req.formData().catch(() => null);
  const locale = form?.get("locale") === "en" ? "en" : "de";
  if (!(await sameOrigin(req))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  // consent to the immediate start (withdrawal right), required before any checkout
  if (!hasConsent(form)) return NextResponse.redirect(`${origin}/${locale}/account?billing=consent#einzelanalyse`, 303);

  const supabase = await createClient();
  const stripe = getStripe();
  const cfg = stripeConfig();
  if (!supabase || !stripe || !cfg?.creditPrice) return NextResponse.redirect(`${origin}/${locale}/account?billing=unavailable`, 303);

  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(`${origin}/${locale}/login?next=/${locale}/account`, 303);

  const account = await loadAccount(supabase);
  const metadata = { user_id: data.user.id, kind: CREDIT_KIND, credits: "1", ...consentMetadata(locale) };
  const legal = await getTranslations({ locale, namespace: "legal" });
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: cfg.creditPrice, quantity: 1 }],
    client_reference_id: data.user.id,
    metadata,
    payment_intent_data: { metadata },
    ...(account.stripeCustomerId ? { customer: account.stripeCustomerId } : { customer_email: data.user.email }),
    locale,
    custom_text: { submit: { message: legal("consent.stripeNote") } },
    success_url: `${origin}/${locale}/account?billing=credit`,
    cancel_url: `${origin}/${locale}/account?billing=canceled`,
  }).catch((err: unknown) => {
    // e.g. a one-off price in subscription mode: show "unavailable" instead of a 500 page
    console.error("stripe checkout failed", err);
    return null;
  });
  if (!session?.url) return NextResponse.redirect(`${origin}/${locale}/account?billing=unavailable`, 303);
  return NextResponse.redirect(session.url, 303);
}
