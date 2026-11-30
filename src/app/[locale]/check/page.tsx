import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, ChevronRight, House, Lightbulb, Lock, ShieldCheck, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ExampleResult, PhoneMock } from "@/components/site/example-result";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { InstallButton } from "@/components/site/install-button";
import { AccentHeading } from "@/components/site/sections";
import { TextCheck } from "./text-check";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkPage" });
  return { title: t("metaTitle"), description: t("lead") };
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
      <main>
        <section className="bg-gradient-to-br from-bg via-bg to-soft">
          <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-8 sm:px-6 md:grid-cols-[1.6fr_1fr]">
            <div className="pb-6">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
                <House className="size-4" aria-hidden />
                <Link href="/" className="hover:text-ink">{nav("start")}</Link>
                <ChevronRight className="size-3.5" aria-hidden />
                <span className="text-ink">{nav("check")}</span>
              </nav>
              <AccentHeading as="h1" before={t("titleBefore")} accent={t("titleAccent")} className="mt-6 text-4xl sm:text-6xl" />
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{t("lead")}</p>
            </div>
            <div className="hidden md:block">
              <PhoneMock />
            </div>
          </div>
        </section>

        <section className="mx-auto -mt-2 max-w-6xl px-4 sm:px-6">
          <TextCheck installButton={<InstallButton size="lg" />} />
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-3 md:divide-x md:divide-line">
          {trust.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4 md:px-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-soft text-brand">
                <Icon className="size-7" strokeWidth={1.75} aria-hidden />
              </span>
              <div>
                <h2 className="text-lg font-bold">{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="mx-auto grid max-w-6xl gap-5 px-4 pb-16 sm:px-6 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <span className="rounded-full bg-soft px-3 py-1 text-sm font-bold text-brand">{t("exampleBadge")}</span>
            <div className="mt-3"><ExampleResult /></div>
          </div>
          <div className="card p-6">
            <h2 className="text-xl font-extrabold">{t("stepsTitle")}</h2>
            <ol className="mt-5 space-y-5">
              {steps.map(({ title, body }, i) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-extrabold text-brand-ink">{i + 1}</span>
                  <div>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-[1.25rem] bg-soft p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold">
              <Lightbulb className="size-6 text-brand" aria-hidden /> {t("tipsTitle")}
            </h2>
            <ul className="mt-4 space-y-3">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-2 text-sm leading-relaxed">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {tip}
                </li>
              ))}
            </ul>
            <Link href="/#fragen" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-brand underline underline-offset-4">
              {t("tipsMore")} <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
