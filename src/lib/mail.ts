import "server-only";
import { contactEmail } from "@/lib/store";

/**
 * Plain-text e-mail via Resend (https://resend.com), used for the legally
 * required confirmations: receipt of a cancellation or withdrawal and the
 * contract confirmation after a purchase. Expected variables:
 *   RESEND_API_KEY  re_… (domain anzeigenlupe.de verified in Resend)
 *   MAIL_FROM       e.g. "Anzeigenlupe <hallo@anzeigenlupe.de>"
 * Without a key nothing is sent and the caller gets false.
 */

export type Mail = { to: string; subject: string; text: string; replyTo?: string };

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function sender(): string {
  return process.env.MAIL_FROM?.trim() || `Anzeigenlupe <${contactEmail()}>`;
}

export async function sendMail(mail: Mail, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: sender(),
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
