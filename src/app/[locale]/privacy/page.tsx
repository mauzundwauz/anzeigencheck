import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return { title: `${t("title")} · Anzeigenlupe`, alternates: pageAlternates(locale, "/privacy") };
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const sections = [1, 2, 3, 9, 10, 4, 8, 5, 6, 7];
  return (
    <>
      <SiteHeader />
      <main className="prose-legal mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <p className="!mt-1 text-sm">{t("updated")}</p>
        {sections.map((i) => (
          <section key={i} id={`s${i}`} className="scroll-mt-24">
            <h2>{t(`s${i}t`)}</h2>
            <p>{t(`s${i}b`)}</p>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
