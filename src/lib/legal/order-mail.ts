import "server-only";
import { getTranslations } from "next-intl/server";
import { sendMail } from "@/lib/mail";
import { contactEmail } from "@/lib/store";
import { formatReceived } from "./contract-request";
import type { LegalSection } from "@/components/legal/legal-sections";

export type Order = {
  to: string;
  kind: "pro" | "single";
  locale: "de" | "en";
  /** smallest currency unit, as Stripe reports it */
  amount: number | null;
  currency: string | null;
  at: Date;
  ref: string;
};

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://anzeigenlupe.de").replace(/\/$/, "");
}

/** Plain text of AGB and Widerrufsbelehrung with model form, for the durable medium. */
export async function legalPlainText(locale: "de" | "en"): Promise<string> {
  const t = await getTranslations({ locale, namespace: "legal" });
  const block = (title: string, sections: LegalSection[]) =>
    [title.toUpperCase(), "", ...sections.flatMap((s) => [s.h, ...s.p, ""])].join("\n");
  return [
    block(t("terms.title"), t.raw("terms.sections") as LegalSection[]),
    block(t("withdrawal.title"), t.raw("withdrawal.sections") as LegalSection[]),
    t("withdrawal.formTitle").toUpperCase(),
    "",
    t("withdrawal.formIntro"),
    ...(t.raw("withdrawal.formLines") as string[]).map((l) => `- ${l}`),
  ].join("\n");
}

/**
 * Contract confirmation (§ 312f BGB) after a paid checkout: content of the
 * contract, the consent to the immediate start, AGB and withdrawal notice.
 * Stripe sends its own receipt; this mail is the legal confirmation.
 */
export async function sendOrderConfirmation(order: Order): Promise<boolean> {
  const t = await getTranslations({ locale: order.locale, namespace: "legal" });
  const pro = order.kind === "pro";
  const price =
    order.amount !== null && order.currency
      ? new Intl.NumberFormat(order.locale, { style: "currency", currency: order.currency.toUpperCase() }).format(order.amount / 100)
      : t(pro ? "mail.orderPricePro" : "mail.orderPriceSingle");
  const base = `${siteUrl()}/${order.locale}`;
  const text = [
    t("mail.hello"),
    "",
    t("mail.orderIntro"),
    "",
    `${t("mail.orderProduct")}: ${pro ? t("form.contract_pro") : t("form.contract_single")}`,
    `${t("mail.orderPrice")}: ${price}${pro ? t("mail.orderPerMonth") : ""}`,
    `${t("mail.orderDate")}: ${formatReceived(order.at, order.locale)}`,
    `${t("mail.orderRef")}: ${order.ref}`,
    pro ? t("mail.orderTermPro") : t("mail.orderTermSingle"),
    "",
    t("mail.orderConsent", { text: pro ? t("consent.pro") : t("consent.single") }),
    "",
    t("mail.orderLinks", { cancel: `${base}/cancel`, withdraw: `${base}/withdraw` }),
    "",
    t("mail.orderAttached"),
    "",
    t("mail.bye"),
    "",
    "----------------------------------------",
    "",
    await legalPlainText(order.locale),
  ].join("\n");
  return sendMail({
    to: order.to,
    replyTo: contactEmail(),
    subject: pro ? t("mail.orderSubjectPro") : t("mail.orderSubjectSingle"),
    text,
  });
}
