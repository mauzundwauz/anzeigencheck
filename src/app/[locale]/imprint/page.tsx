import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

// Not indexed (from the KUPPLR base): an imprint is for visitors who need it, not for search results.
export const metadata: Metadata = { title: "Impressum · Anzeigencheck", robots: { index: false, follow: true } };

export default async function ImprintPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("imprint");
  const facts = [
    { label: t("providerLabel"), lines: [t("provider"), t("street"), t("city")] },
    { label: t("contactLabel"), lines: [t("email")] },
    { label: t("responsibleLabel"), lines: [t("responsible")] },
    { label: t("disputeLabel"), lines: [t("dispute")] },
  ];
  return (
    <>
      <SiteHeader />
      <main className="prose-legal mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        {facts.map((f) => (
          <section key={f.label}>
            <h2>{f.label}</h2>
            {f.lines.map((l) => <p key={l} className="!mt-0.5">{l}</p>)}
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
