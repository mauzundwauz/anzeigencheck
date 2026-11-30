import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNext } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const OTP_TYPES = ["magiclink", "email", "signup", "email_change"] as const satisfies readonly EmailOtpType[];
function otpType(value: string | null): EmailOtpType | null {
  return OTP_TYPES.find((type) => type === value) ?? null;
}

/**
 * Turns the e-mail login link into a session and continues to ?next=
 * (from the KUPPLR base). Two link kinds:
 *  - ?code=…               PKCE, same browser that asked for the link;
 *  - ?token_hash=…&type=…  when the Supabase mail template points here,
 *                          works in any browser.
 * Without a valid code the redirect still happens; the login page then
 * shows the "link expired" note.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = otpType(searchParams.get("type"));
  const next = safeNext(searchParams.get("next")) ?? "/de/account";

  const supabase = await createClient();
  let ok = false;
  if (supabase && code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (supabase && tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (!ok) {
    const locale = next.split("/")[1] === "en" ? "en" : "de";
    return NextResponse.redirect(`${origin}/${locale}/login?expired=1`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
