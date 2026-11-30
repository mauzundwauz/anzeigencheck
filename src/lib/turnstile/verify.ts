import "server-only";

/**
 * Cloudflare Turnstile — server-side validation (taken from the KUPPLR base).
 *
 * Mandatory, not optional. The widget on the page proves nothing on its
 * own: anyone can post any string to a form endpoint without ever
 * loading it. Only this call decides whether a submission is real.
 *
 * Three properties of the token shape the code below:
 *   * it is valid for five minutes,
 *   * it may be validated exactly once,
 *   * it is at most 2048 characters.
 *
 * The second one is why a failed send must not be retried with the same
 * token — Cloudflare answers `timeout-or-duplicate`, and the person sees
 * "verification failed" for a form they filled in correctly.
 */

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 8_000;
const MAX_TOKEN = 2048;

export type TurnstileResult =
  | { ok: true }
  | { ok: false; reason: "missing" | "expired" | "failed" | "unavailable" };

/**
 * The site key for the widget. It is public by design (it ends up in the
 * page), but Vercel refuses a "Sensitive" variable with the NEXT_PUBLIC_
 * prefix — so the plain name works too. Read on the server only and
 * handed to the forms as a prop.
 */
export function turnstileSiteKey(): string {
  return (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || "").trim();
}

/** True when the site key is configured — the form hides itself otherwise. */
export function turnstileConfigured(): boolean {
  return Boolean(turnstileSiteKey() && process.env.TURNSTILE_SECRET_KEY);
}

export async function verifyTurnstile(
  token: string | null,
  remoteIp: string | null,
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  /* No secret means the check cannot happen. Refusing rather than
     waving the submission through: a contact form that silently stops
     verifying is a spam funnel nobody notices until the inbox is
     full. */
  if (!secret) return { ok: false, reason: "unavailable" };

  if (!token || token.length > MAX_TOKEN) {
    return { ok: false, reason: "missing" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    if (remoteIp) body.append("remoteip", remoteIp);

    const response = await fetch(VERIFY_URL, {
      method: "POST",
      body,
      signal: controller.signal,
    });
    const result = (await response.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (result.success) return { ok: true };

    /* An expired or already-used token is the common case and deserves
       its own message: the person did nothing wrong, the form simply sat
       open too long. Telling them to try again is useful; "verification
       failed" is not. */
    const codes = result["error-codes"] ?? [];
    if (
      codes.includes("timeout-or-duplicate") ||
      codes.includes("invalid-input-response")
    ) {
      return { ok: false, reason: "expired" };
    }
    return { ok: false, reason: "failed" };
  } catch {
    // Network trouble or the timeout. Not the visitor's fault, and a
    // different message from a failed challenge.
    return { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}

/** A person needs a few seconds to fill in a form; a bot does not. */
const MIN_FILL_MS = 3000;

/**
 * For forms whose rows the database itself limits (0107: 3PL inquiries,
 * 5 an hour per sender, 100 a day): Turnstile when it is set up,
 * otherwise the minimum time on the page (hidden field `t`, set by the
 * form when it appears). "bot" is answered like a success by the caller —
 * telling a bot why helps it. Mail-only forms (contact, demo) keep
 * requiring Turnstile: nothing else limits them.
 */
export async function verifyHuman(
  formData: FormData,
  remoteIp: string | null,
): Promise<TurnstileResult | { ok: false; reason: "bot" }> {
  if (turnstileConfigured()) {
    return verifyTurnstile(String(formData.get("cf-turnstile-response") ?? "") || null, remoteIp);
  }
  const shown = Number(formData.get("t"));
  if (!Number.isFinite(shown) || shown <= 0 || Date.now() - shown < MIN_FILL_MS) return { ok: false, reason: "bot" };
  return { ok: true };
}
