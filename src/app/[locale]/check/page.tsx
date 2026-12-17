import Image from "next/image";
import { pageAlternates } from "@/lib/seo/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Check, ChevronRight, House, Lightbulb, Lock, ShieldCheck, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ExampleResult } from "@/components/site/example-result";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { InstallButton } from "@/components/site/install-button";
import { AccentHeading } from "@/components/site/sections";
import { TextCheck } from "./text-check";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkPage" });
  return { title: t("metaTitle"), description: t("lead"), alternates: pageAlternates(locale, "/check") };
}

export default async function CheckPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkPage");
  const nav = await getTranslations("nav");

  const trust = [
    { icon: Zap, title: t("trust1T"), body: t("trust1B") },
    { icon: ShieldCheck, title: t("trust2T"), body: t("trust2B") },
    { icon: Lock, title: t("trust3T"), body: t("trust3B") },
  ];
  const steps = [
    { title: t("step1T"), body: t("step1B") },
    { title: t("step2T"), body: t("step2B") },
    { title: t("step3T"), body: t("step3B") },
  ];
  const tips = [t("tip1"), t("tip2"), t("tip3")];

  return (
    <>
      <SiteHeader />
      <main className="bg-[radial-gradient(70%_40%_at_90%_0%,var(--band-a)_0%,transparent_70%)]">
        <section className="mx-auto grid max-w-[1024px] items-end gap-6 px-4 pt-7 sm:px-6 md:grid-cols-[1.6fr_1fr]">
          <div className="pb-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] text-ink/80">
              <House className="size-4" aria-hidden />
              <Link href="/" className="hover:text-brand">{nav("start")}</Link>
              <ChevronRight className="size-4" aria-hidden />
              <span>{nav("check")}</span>
            </nav>
            <AccentHeading as="h1" before={t("titleBefore")} accent={t("titleAccent")} className="mt-7 text-[36px] leading-none sm:text-[49px]" accentClass="text-tint-ink" />
            <p className="mt-8 max-w-[36rem] text-[17px] leading-snug text-ink/85">{t("lead")}</p>
          </div>
          <div className="hidden md:block">
            <Image src="/design/check-phone.webp" alt="" width={720} height={500} priority className="art w-full [mask-image:radial-gradient(ellipse_70%_75%_at_55%_45%,#000_70%,transparent_100%)]" />
          </div>
        </section>

        <section className="relative z-10 mx-auto -mt-2 max-w-[1000px] px-4 sm:px-9">
          <TextCheck installButton={<InstallButton size="lg" />} />
        </section>

        <section className="mx-auto grid max-w-[1000px] gap-6 px-4 py-10 sm:px-6 md:grid-cols-3 md:divide-x md:divide-line">
          {trust.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4 md:px-5">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-tint text-brand">
                <Icon className="size-8" strokeWidth={1.75} aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-[16px] font-bold">{title}</h2>
                <p className="mt-1 text-[14px] leading-snug text-ink/75">{body}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="mx-auto grid max-w-[1024px] gap-4 px-4 pb-14 sm:px-6 lg:grid-cols-[0.95fr_1.55fr_0.9fr]">
          <div className="card rounded-2xl p-6">
            <h2 className="font-display text-[18px] font-bold">{t("stepsTitle")}</h2>
            <ol className="mt-4 space-y-4">
              {steps.map(({ title, body }, i) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#13a947] to-[#038129] font-display text-[14px] font-bold text-white ring-4 ring-tint">{i + 1}</span>
                  <div>
                    <h3 className="font-display text-[14.5px] font-bold">{title}</h3>
                    <p className="mt-0.5 text-[12px] leading-snug text-ink/75">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="card rounded-2xl p-3.5">
            <span className="ml-2 inline-block rounded-lg bg-tint px-3 py-1 font-display text-[12.5px] font-bold text-tint-ink">{t("exampleBadge")}</span>
            <div className="mt-2 [&>.card]:border-0 [&>.card]:shadow-none"><ExampleResult compact /></div>
          </div>
          <div className="rounded-2xl bg-[linear-gradient(160deg,var(--band-a)_0%,var(--band-b)_100%)] p-6">
            <h2 className="flex items-center gap-2 font-display text-[18px] font-bold">
              <Lightbulb className="size-7 text-brand" aria-hidden /> {t("tipsTitle")}
            </h2>
            <ul className="mt-4 space-y-3.5">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-3 text-[14px] leading-snug">
                  <Check className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={3} aria-hidden /> {tip}
                </li>
              ))}
            </ul>
            <Link href="/help" className="mt-5 inline-flex items-center gap-1.5 font-display text-[14px] font-bold text-brand underline underline-offset-4">
              {t("tipsMore")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
