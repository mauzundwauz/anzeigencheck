import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, ChevronRight, MousePointer2, Puzzle, Search, Settings, ShieldAlert } from "lucide-react";
import { LaptopMock } from "@/components/site/example-result";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Sparks, Swoosh } from "@/components/site/illustrations";
import { CheckTiles, CtaBanner, Section } from "@/components/site/sections";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "howPage" });
  return { title: t("metaTitle"), description: t("lead") };
}

/* Small illustrations for the three step cards. */
function StepArt({ step }: { step: 1 | 2 | 3 }) {
  if (step === 1) {
    return (
      <div className="relative mx-auto mt-6 flex w-full max-w-64 items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 shadow-card" aria-hidden>
        <span className="h-2.5 flex-1 rounded-full bg-line" />
        <span className="grid size-8 place-items-center rounded-lg bg-brand text-brand-ink"><Puzzle className="size-4" /></span>
        <MousePointer2 className="absolute -bottom-5 right-2 size-7 fill-brand text-brand" />
        <Sparks className="absolute -right-5 -top-5 size-8" />
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="relative mx-auto mt-6 w-44" aria-hidden>
        <div className="rounded-t-xl border-[6px] border-[#1d2622] bg-surface px-4 py-5">
          <Search className="mx-auto size-10 text-brand" strokeWidth={2.5} />
          <div className="mt-3 h-2.5 rounded-full bg-line"><div className="h-full w-3/5 rounded-full bg-brand" /></div>
        </div>
        <div className="mx-[-10%] h-2.5 rounded-b-lg bg-[#3a4641]" />
        <Sparks className="absolute -right-6 -top-4 size-8" />
      </div>
    );
  }
  return (
    <div className="relative mx-auto mt-6 w-full max-w-52 rounded-2xl border border-line bg-surface p-3 shadow-card" aria-hidden>
      <div className="flex items-center gap-2 rounded-lg bg-[#fde7e7] p-2 font-extrabold text-stop">
        <ShieldAlert className="size-6" /> <span className="h-2.5 flex-1 rounded-full bg-stop/30" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="mt-2 flex items-center gap-2">
          <Check className="size-4 text-brand" />
          <span className="h-2 flex-1 rounded-full bg-line" />
        </div>
      ))}
      <Sparks className="absolute -right-5 -top-5 size-8" />
    </div>
  );
}

export default async function HowItWorksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("howPage");
  const steps = [
    { n: 1 as const, title: t("s1t"), body: t("s1b") },
    { n: 2 as const, title: t("s2t"), body: t("s2b") },
    { n: 3 as const, title: t("s3t"), body: t("s3b") },
  ];

  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-hero-glow">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-14 pt-10 sm:px-6 md:pt-14 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/15">
                <Settings className="size-4 text-accent" aria-hidden /> {t("eyebrow")}
              </p>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
                {t("title")}{" "}
                <span className="relative inline-block whitespace-nowrap text-accent">
                  {t("titleAccent")}
                  <Swoosh className="absolute -bottom-2 left-0 h-3 w-full" />
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-hero-ink/90">{t("lead")}</p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-semibold text-white">
                {[t("p1"), t("p2"), t("p3")].map((x) => (
                  <li key={x} className="flex items-center gap-1.5">
                    <span className="grid size-5 place-items-center rounded-full bg-brand"><Check className="size-3.5" aria-hidden /></span> {x}
                  </li>
                ))}
              </ul>
            </div>
            <LaptopMock />
          </div>
        </section>

        <Section className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("stepsTitle")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted">{t("stepsLead")}</p>
          <ol className="mt-10 grid gap-6 text-left md:grid-cols-3">
            {steps.map(({ n, title, body }) => (
              <li key={n} className="card relative flex flex-col bg-gradient-to-b from-surface to-soft p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-full bg-brand font-extrabold text-brand-ink">{n}</span>
                  <h3 className="text-xl font-extrabold">{title}</h3>
                </div>
                <p className="mt-3 pl-12 text-sm leading-relaxed text-muted">{body}</p>
                <div className="mt-auto pb-2"><StepArt step={n} /></div>
                {n < 3 && <ChevronRight className="absolute -right-5 top-1/3 hidden size-6 text-brand md:block" aria-hidden />}
              </li>
            ))}
          </ol>
        </Section>

        <Section>
          <CheckTiles />
        </Section>

        <section className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-6 rounded-3xl bg-soft px-6 py-8 md:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{t("platformsTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("platformsLead")}</p>
            </div>
            <ul className="flex flex-wrap gap-3 md:justify-end">
              <li className="card flex items-center gap-2 px-5 py-3 font-bold">
                <span className="size-2.5 rounded-full bg-go" aria-hidden /> Kleinanzeigen <span className="text-xs font-semibold text-brand">{t("live")}</span>
              </li>
              {["Vinted", "willhaben"].map((name) => (
                <li key={name} className="flex items-center gap-2 rounded-[1.25rem] border border-dashed border-muted/40 px-5 py-3 font-bold text-muted">
                  {name} <span className="text-xs font-semibold">{t("planned")}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <CtaBanner />
      </main>
      <SiteFooter />
    </>
  );
}
