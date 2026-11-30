import { getTranslations, setRequestLocale } from "next-intl/server";
import { CircleHelp, Mail, MessageSquareHeart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { contactEmail } from "@/lib/store";
import { ContactForm } from "./contact-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contactPage" });
  return { title: t("metaTitle"), description: t("lead") };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contactPage");
  const mail = contactEmail();
  const box = "card flex items-start gap-4 rounded-xl p-4";
  return (
    <>
      <SiteHeader />
      <main className="bg-[radial-gradient(60%_40%_at_10%_0%,#dff5e7_0%,transparent_70%)]">
        <section className="mx-auto grid max-w-[960px] gap-10 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-[1fr_1.1fr]">
          <div>
            <span className="rounded-lg bg-[#d9f3e2] px-3 py-1 font-display text-[12.5px] font-bold text-[#0a6b30]">{t("badge")}</span>
            <h1 className="mt-4 font-display text-[31px] font-extrabold tracking-[-0.02em] sm:text-[36px]">{t("title")}</h1>
            <p className="mt-3 text-[15.5px] leading-snug text-ink/80">{t("lead")}</p>
            <div className="mt-7 space-y-3">
              <div className={box}>
                <Mail className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="font-display font-bold">{t("emailT")}</p>
                  {mail ? (
                    <a href={`mailto:${mail}`} className="text-[14px] text-brand hover:underline">{mail}</a>
                  ) : (
                    <Link href="/imprint" className="text-[14px] text-brand hover:underline">{t("emailImprint")}</Link>
                  )}
                </div>
              </div>
              <div className={box}>
                <CircleHelp className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="font-display font-bold">{t("helpT")}</p>
                  <Link href="/help" className="text-[14px] text-brand hover:underline">{t("helpB")}</Link>
                </div>
              </div>
              <div className={box}>
                <MessageSquareHeart className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
                <div>
                  <p className="font-display font-bold">{t("feedbackT")}</p>
                  <p className="text-[14px] text-ink/80">{t("feedbackB")}</p>
                </div>
              </div>
            </div>
          </div>
          <ContactForm email={mail} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
