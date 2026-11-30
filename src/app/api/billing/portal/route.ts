import { NextResponse } from "next/server";
import { loadAccount } from "@/lib/account/account";
import { getStripe } from "@/lib/billing/stripe";
import { requestOrigin, sameOrigin } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** POST /api/billing/portal → Stripe customer portal (cancel, invoices, payment method). */
export async function POST(req: Request) {
  const origin = await requestOrigin();
  const form = await req.formData().catch(() => null);
  const locale = form?.get("locale") === "en" ? "en" : "de";
  if (!(await sameOrigin(req))) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const supabase = await createClient();
  const stripe = getStripe();
  if (!supabase || !stripe) return NextResponse.redirect(`${origin}/${locale}/account?billing=unavailable`, 303);
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(`${origin}/${locale}/login`, 303);

  const account = await loadAccount(supabase);
  if (!account.stripeCustomerId) return NextResponse.redirect(`${origin}/${locale}/account`, 303);

  const portal = await stripe.billingPortal.sessions.create({
    customer: account.stripeCustomerId,
    locale,
    return_url: `${origin}/${locale}/account`,
  });
  return NextResponse.redirect(portal.url, 303);
}
