"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { sendMail, siteUrl } from "@/lib/mail/send";
import { renderMailHtml, renderMailText, type MailContent } from "@/lib/mail/template";
import { contactEmail } from "@/lib/store";
import { verifyHuman } from "@/lib/turnstile/verify";
import { formatDay, formatReceived, parseContractRequest, requestLines, requestRows, type ContractRequest } from "./contract-request";

export type ContractState = {
  error?: "invalid" | "captcha" | "send";
  done?: { receivedAt: string; lines: string[]; effect: string; email: string; mailed: boolean };
};

const LABEL_KEYS = [
  "name", "email", "accountEmail", "contract", "contract_pro", "contract_single", "cancelType",
  "cancel_regular", "cancel_extraordinary", "cancelDate", "cancelDateNext", "orderDate", "reason",
] as const;

/**
 * Cancellation button (§ 312k BGB) and withdrawal function (§ 356a BGB).
 * Without login and without storage: the request goes by e-mail to us
 * (reply-to the customer) and, with date and time of receipt, to the
 * customer as the confirmation on a durable medium. We process it by hand
 * in Stripe; an unauthenticated form must not end anybody's subscription.
 */
export async function submitContractRequest(_prev: ContractState, formData: FormData): Promise<ContractState> {
  const request = parseContractRequest(formData);
  if (!request) return { error: "invalid" };

  // honeypot or a form sent faster than a person reads: same answer, no mail
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || null;
  const human = String(formData.get("website") ?? "").trim() === "" ? await verifyHuman(formData, ip) : ({ ok: false, reason: "bot" } as const);
  if (!human.ok && human.reason !== "bot") return { error: "captcha" };

  const t = await getTranslations({ locale: request.locale, namespace: "legal" });
  const labels = Object.fromEntries(LABEL_KEYS.map((k) => [k, t(`form.${k}`)]));
  const receivedAt = formatReceived(new Date(), request.locale);
  const lines = requestLines(request, labels);
  const effect = effectText(request, t);
  const done = { receivedAt, lines, effect, email: request.email };
  if (!human.ok) return { done: { ...done, mailed: true } };

  const cancel = request.mode === "cancel";
  const rows: [string, string][] = [[t("form.receivedAt"), receivedAt], ...requestRows(request, labels)];

  // our copy first: without it the statement would be lost
  const owner = await sendMail({
    to: contactEmail(),
    replyTo: request.email,
    subject: `${cancel ? t("mail.ownerCancel") : t("mail.ownerWithdraw")}: ${request.name}`,
    text: [...rows.map(([k, v]) => `${k}: ${v}`), "", effect].join("\n"),
  });
  if (!owner) return { error: "send" };

  const mail: MailContent = {
    lang: request.locale,
    preheader: cancel ? t("mail.cancelIntro", { date: receivedAt }) : t("mail.withdrawIntro", { date: receivedAt }),
    heading: cancel ? t("mail.cancelSubject") : t("mail.withdrawSubject"),
    paragraphs: [t("mail.hello"), cancel ? t("mail.cancelIntro", { date: receivedAt }) : t("mail.withdrawIntro", { date: receivedAt })],
    rows,
    after: [effect, t("mail.bye")],
    note: t("mail.keepNote"),
    siteUrl: siteUrl(),
  };
  const mailed = await sendMail({
    to: request.email,
    replyTo: contactEmail(),
    subject: mail.heading,
    text: renderMailText(mail),
    html: renderMailHtml(mail),
  });
  return { done: { ...done, mailed } };
}

function effectText(r: ContractRequest, t: (key: string, values?: Record<string, string>) => string): string {
  if (r.mode === "withdraw") return t("withdraw.effect");
  if (r.cancelType === "extraordinary") return t("cancel.effectExtraordinary");
  return r.cancelDate ? t("cancel.effectDate", { date: formatDay(r.cancelDate, r.locale) }) : t("cancel.effectRegular");
}
