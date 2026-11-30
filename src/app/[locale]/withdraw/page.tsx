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
  return { title: `${t("withdraw.title")} · Anzeigenlupe`, robots: { index: false, follow: true } };
}

export default async function WithdrawPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("withdraw.title")}</h1>
        <p className="mt-3 text-muted">{t("withdraw.lead")}</p>
        <p className="mt-2 text-sm text-muted">
          <Link href="/withdrawal" className="underline hover:text-brand">{t("links.withdrawal")}</Link>
        </p>
        <div className="mt-8">
          <ContractForm mode="withdraw" locale={locale === "en" ? "en" : "de"} siteKey={turnstileSiteKey()} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
