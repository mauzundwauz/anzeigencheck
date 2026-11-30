import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { contactEmail } from "@/lib/store";

/**
 * E-mail over our own SMTP server (the same one Supabase Auth uses), for the
 * legally required confirmations: receipt of a cancellation or withdrawal
 * and the contract confirmation after a purchase. Variables (values as in
 * Supabase → Authentication → SMTP Settings):
 *   SMTP_HOST, SMTP_PORT (465 = TLS, 587 = STARTTLS), SMTP_USER, SMTP_PASS,
 *   SMTP_FROM e.g. "Anzeigenlupe <hallo@anzeigenlupe.de>"
 * Without host or password nothing is sent and the caller gets false.
 */

export type Mail = { to: string; subject: string; text: string; html?: string; replyTo?: string };

export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_PASS);
}

function sender(): string {
  return process.env.SMTP_FROM?.trim() || `Anzeigenlupe <${contactEmail()}>`;
}

let cached: Transporter | null = null;

function transport(): Transporter | null {
  if (!mailConfigured()) return null;
  if (cached) return cached;
  const port = Number(process.env.SMTP_PORT) || 465;
  cached = nodemailer.createTransport({
    host: process.env.SMTP_HOST!.trim(),
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER?.trim() || contactEmail(), pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return cached;
}

export async function sendMail(mail: Mail, via: Pick<Transporter, "sendMail"> | null = transport()): Promise<boolean> {
  if (!via) return false;
  try {
    await via.sendMail({
      from: sender(),
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      ...(mail.html ? { html: mail.html } : {}),
      ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
    });
    return true;
  } catch {
    return false;
  }
}

/** Public address of the site, used for links and the logo in mails. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://anzeigenlupe.de").replace(/\/$/, "");
}
