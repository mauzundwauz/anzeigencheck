import "server-only";
import { getTranslations } from "next-intl/server";
import { sendMail, siteUrl } from "@/lib/mail/send";
import { renderMailHtml, renderMailText, type MailContent, type MailSection } from "@/lib/mail/template";
import { contactEmail } from "@/lib/store";
import { formatReceived } from "./contract-request";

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

/** AGB and Widerrufsbelehrung with model form, for the durable medium. */
export async function legalAppendix(locale: "de" | "en"): Promise<NonNullable<MailContent["appendix"]>> {
  const t = await getTranslations({ locale, namespace: "legal" });
  return [
    { title: t("terms.title"), sections: t.raw("terms.sections") as MailSection[] },
    {
      title: t("withdrawal.title"),
      sections: [
        ...(t.raw("withdrawal.sections") as MailSection[]),
        { h: t("withdrawal.formTitle"), p: [t("withdrawal.formIntro"), ...(t.raw("withdrawal.formLines") as string[])] },
      ],
    },
  ];
}

/** The confirmation mail as content, so it can be rendered for previews too. */
export async function orderMail(order: Order): Promise<MailContent> {
  const t = await getTranslations({ locale: order.locale, namespace: "legal" });
  const pro = order.kind === "pro";
  const price =
    order.amount !== null && order.currency
      ? new Intl.NumberFormat(order.locale, { style: "currency", currency: order.currency.toUpperCase() }).format(order.amount / 100)
      : t(pro ? "mail.orderPricePro" : "mail.orderPriceSingle");
  const base = `${siteUrl()}/${order.locale}`;
  return {
    lang: order.locale,
    preheader: t("mail.orderIntro"),
    heading: pro ? t("mail.orderSubjectPro") : t("mail.orderSubjectSingle"),
    paragraphs: [t("mail.hello"), t("mail.orderIntro")],
    rows: [
      [t("mail.orderProduct"), pro ? t("form.contract_pro") : t("form.contract_single")],
      [t("mail.orderPrice"), `${price}${pro ? t("mail.orderPerMonth") : ""}`],
      [t("mail.orderDate"), formatReceived(order.at, order.locale)],
      [t("mail.orderRef"), order.ref],
    ],
    button: { label: t("mail.orderButton"), url: `${base}/account` },
    after: [
      pro ? t("mail.orderTermPro") : t("mail.orderTermSingle"),
      t("mail.orderConsent", { text: pro ? t("consent.pro") : t("consent.single") }),
      t("mail.orderLinks", { cancel: `${base}/cancel`, withdraw: `${base}/withdraw` }),
      t("mail.orderAttached"),
      t("mail.bye"),
    ],
    appendix: await legalAppendix(order.locale),
    siteUrl: siteUrl(),
  };
}

/**
 * Contract confirmation (§ 312f BGB) after a paid checkout: content of the
 * contract, the consent to the immediate start, AGB and withdrawal notice.
 * Stripe sends its own receipt; this mail is the legal confirmation.
 */
export async function sendOrderConfirmation(order: Order): Promise<boolean> {
  const mail = await orderMail(order);
  return sendMail({
    to: order.to,
    replyTo: contactEmail(),
    subject: mail.heading,
    text: renderMailText(mail),
    html: renderMailHtml(mail),
  });
}
