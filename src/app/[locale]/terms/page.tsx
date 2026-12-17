import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalSections, type LegalSection } from "@/components/legal/legal-sections";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: `${t("terms.title")} · Anzeigenlupe`, alternates: pageAlternates(locale, "/terms") };
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  return (
    <>
      <SiteHeader />
      <main className="prose-legal mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("terms.title")}</h1>
        <p className="!mt-1 text-sm">{t("updated")}</p>
        <LegalSections sections={t.raw("terms.sections") as LegalSection[]} />
      </main>
      <SiteFooter />
    </>
  );
}
