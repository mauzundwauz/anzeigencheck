import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContractForm } from "@/components/legal/contract-form";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Link } from "@/i18n/navigation";
import { turnstileSiteKey } from "@/lib/turnstile/verify";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: `${t("cancel.title")} · Anzeigenlupe`, robots: { index: false, follow: true } };
}

export default async function CancelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("cancel.title")}</h1>
        <p className="mt-3 text-muted">{t("cancel.lead")}</p>
        <p className="mt-2 text-sm text-muted">
          <Link href="/account" className="underline hover:text-brand">{t("cancel.portalHint")}</Link>
        </p>
        <div className="mt-8">
          <ContractForm mode="cancel" locale={locale === "en" ? "en" : "de"} siteKey={turnstileSiteKey()} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
