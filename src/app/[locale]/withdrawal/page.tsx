import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalSections, type LegalSection } from "@/components/legal/legal-sections";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: `${t("withdrawal.title")} · Anzeigenlupe`, alternates: pageAlternates(locale, "/withdrawal") };
}

export default async function WithdrawalNoticePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  return (
    <>
      <SiteHeader />
      <main className="prose-legal mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("withdrawal.title")}</h1>
        <p className="!mt-1 text-sm">{t("updated")}</p>
        <p>{t("withdrawal.lead")}</p>
        <LegalSections sections={t.raw("withdrawal.sections") as LegalSection[]} />
        <section id="formular" className="mt-10 scroll-mt-24 rounded-2xl border border-line bg-surface p-6">
          <h2 className="!mt-0">{t("withdrawal.formTitle")}</h2>
          <p>{t("withdrawal.formIntro")}</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted">
            {(t.raw("withdrawal.formLines") as string[]).map((l) => <li key={l}>{l}</li>)}
          </ul>
          <Link href="/withdraw" className="btn btn-primary mt-5 !no-underline">{t("links.withdraw")}</Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
