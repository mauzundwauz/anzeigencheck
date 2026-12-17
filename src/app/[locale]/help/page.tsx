import Image from "next/image";
import { pageAlternates } from "@/lib/seo/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { FaqBrowser, type FaqCategory } from "./faq-browser";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });
  return { title: t("metaTitle"), description: t("lead"), alternates: pageAlternates(locale, "/help") };
}

type QA = { q: string; a: string };

export default async function HelpPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("help");
  const categories: FaqCategory[] = [
    { id: "general", label: t("catGeneral"), items: t.raw("general") as QA[] },
    { id: "check", label: t("catCheck"), items: t.raw("check") as QA[] },
    { id: "privacy", label: t("catPrivacy"), items: t.raw("privacy") as QA[] },
    { id: "plans", label: t("catPlans"), items: t.raw("plans") as QA[] },
  ];
  return (
    <>
      <SiteHeader />
      <main className="bg-[radial-gradient(60%_40%_at_85%_0%,var(--band-a)_0%,transparent_70%)]">
        <section className="mx-auto max-w-[1024px] px-4 pb-16 pt-10 sm:px-6">
          <div className="grid items-center gap-6 md:grid-cols-[1.6fr_1fr]">
            <div>
              <span className="rounded-lg bg-tint px-3 py-1 font-display text-[12.5px] font-bold text-tint-ink">{t("badge")}</span>
              <h1 className="mt-4 font-display text-[31px] font-extrabold tracking-[-0.02em] sm:text-[36px]">{t("title")}</h1>
              <p className="mt-2 text-[15.5px] text-ink/80">{t("lead")}</p>
            </div>
            <Image src="/design/contact-chat.webp" alt="" width={214} height={190} className="art ml-auto hidden w-36 md:block" />
          </div>
          <FaqBrowser
            categories={categories}
            labels={{ search: t("search"), searchButton: t("searchButton"), noResults: t("noResults"), all: t("all") }}
          />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
