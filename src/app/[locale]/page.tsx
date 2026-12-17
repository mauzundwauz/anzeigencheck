import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, Check, ChevronDown, ChevronRight, Layers, Lightbulb, Lock, Mail, Puzzle, Scale, Search, ShieldCheck, ShieldHalf, Sparkles, EyeOff, Zap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ExampleResult } from "@/components/site/example-result";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { HeroTextForm } from "@/components/site/hero-text-form";
import { InstallButton } from "@/components/site/install-button";
import { PlatformLogos } from "@/components/site/platform-logos";
import { CheckDot, Section } from "@/components/site/sections";
import { Swoosh } from "@/components/site/illustrations";
import { pageAlternates } from "@/lib/seo/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return { alternates: pageAlternates(locale, "") };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  const helps = [
    { icon: ShieldCheck, title: t("helps.oneT"), body: t("helps.oneB") },
    { icon: Zap, title: t("helps.twoT"), body: t("helps.twoB") },
    { icon: Layers, title: t("helps.threeT"), body: t("helps.threeB") },
    { icon: Lightbulb, title: t("helps.fourT"), body: t("helps.fourB") },
    { icon: Lock, title: t("helps.fiveT"), body: t("helps.fiveB") },
  ];
  const steps = [
    { icon: Puzzle, title: t("how.s1t"), body: t("how.s1b") },
    { icon: Search, title: t("how.s2t"), body: t("how.s2b") },
    { icon: ShieldCheck, title: t("how.s3t"), body: t("how.s3b") },
  ];
  const promises = [
    { icon: ShieldHalf, title: t("why.oneT"), body: t("why.oneB") },
    { icon: EyeOff, title: t("why.twoT"), body: t("why.twoB") },
    { icon: Scale, title: t("why.threeT"), body: t("why.threeB") },
  ];
  const faq = [1, 2, 3, 4, 5, 6].map((i) => ({ q: t(`faq.q${i}`), a: t(`faq.a${i}`) }));

  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="bg-hero-glow overflow-hidden">
          <div className="mx-auto grid max-w-[1024px] items-center gap-6 px-4 pb-10 pt-8 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:pb-8">
            <div className="lg:pb-6">
              <p className="inline-flex items-center gap-2 rounded-lg bg-[#0e6b4a]/70 px-3 py-1.5 font-display text-[14px] font-semibold text-white">
                <BadgeCheck className="size-[18px] text-accent" aria-hidden /> {t("hero.eyebrow")}
              </p>
              <h1 className="mt-4 font-display text-[29.5px] font-extrabold leading-[1.08] tracking-[-0.02em] text-white sm:text-[37.5px]">
                {t("hero.title")}{" "}
                <span className="relative inline-block whitespace-nowrap text-accent">
                  {t("hero.titleAccent")}
                  <Swoosh className="absolute -bottom-[0.2em] left-[4%] h-[0.22em] w-[92%]" />
                </span>
              </h1>
              <p className="mt-5 max-w-[34rem] text-[16px] leading-snug text-white/90">{t("hero.lead")}</p>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold text-white">
                {[t("hero.point1"), t("hero.point2"), t("hero.point3")].map((x) => (
                  <li key={x} className="flex items-center gap-1.5"><CheckDot /> {x}</li>
                ))}
              </ul>
              <div className="mt-6"><HeroTextForm /></div>
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-white/85">
                <Lock className="size-4" aria-hidden /> {t("hero.trust1")} <span aria-hidden className="text-white/40">|</span> {t("hero.trust2")}
              </p>
            </div>
            <div className="relative -mx-4 sm:mx-0">
              {/* Soft glow below the laptop so it sits on the hero instead of floating */}
              <div aria-hidden className="pointer-events-none absolute inset-x-[8%] bottom-[2%] h-[22%] rounded-[50%] bg-accent/25 blur-3xl" />
              <Image
                src="/design/hero-laptop.webp"
                alt={t("hero.visualAlt")}
                width={1200}
                height={737}
                priority
                className="relative w-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.45)] lg:-ml-[6%] lg:w-[110%] lg:max-w-none"
              />
            </div>
          </div>
        </section>

        {/* Unterstützte Plattformen: nur Nennung, keine Partnerschaft */}
        <section className="mx-auto max-w-[1024px] px-4 pt-6 sm:px-6" aria-label={t("platformBar.title")}>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-5">
            <p className="font-display text-[14px] font-bold text-muted">{t("platformBar.title")}</p>
            <PlatformLogos size="sm" className="justify-center" />
          </div>
          <p className="mt-2 text-center text-[11.5px] leading-snug text-muted">{t("platformBar.note")}</p>
        </section>

        {/* So hilft dir Anzeigenlupe */}
        <Section className="pt-6 text-center">
          <h2 className="font-display text-[24.5px] font-extrabold tracking-[-0.02em] sm:text-[31px]">
            {t("helps.titleBefore")} Anzeigen<span className="text-brand">lupe</span>{t("helps.titleAfter")}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-[15.5px] leading-snug text-ink/75">{t("helps.lead")}</p>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {helps.map(({ icon: Icon, title, body }) => (
              <div key={title} className="card rounded-xl px-2 pb-4 pt-3">
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-[radial-gradient(circle,var(--band-a)_0%,var(--band-b)_60%,transparent_72%)] text-brand">
                  <Icon className="size-10" strokeWidth={1.6} aria-hidden />
                </span>
                <h3 className="mt-1 font-display text-[16.5px] font-bold leading-tight">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-snug text-ink/80">{body}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* 3 Schritte */}
        <section id="so-gehts" className="mx-auto max-w-[1040px] scroll-mt-24 px-4 sm:px-2">
          <div className="grid items-center gap-4 rounded-2xl bg-[linear-gradient(90deg,var(--band-a)_0%,var(--band-b)_100%)] px-5 py-4 lg:grid-cols-[1.15fr_2.6fr]">
            <h2 className="font-display text-[19.5px] font-extrabold leading-[1.15] tracking-[-0.02em] sm:text-[21px]">{t("how.title")}</h2>
            <ol className="grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="relative flex items-start gap-3">
                  <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#13a947] to-[#038129] font-display text-[12.5px] font-bold text-white">{i + 1}</span>
                  <div>
                    <Icon className="size-9 text-brand" strokeWidth={1.75} aria-hidden />
                    <h3 className="mt-1.5 font-display text-[15px] font-bold">{title}</h3>
                    <p className="mt-0.5 text-[13px] leading-snug text-ink/80">{body}</p>
                  </div>
                  {i < 2 && <ChevronRight className="absolute -right-3 top-12 hidden size-6 text-ink md:block" aria-hidden />}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Beispielergebnis */}
        <Section className="grid items-center gap-6 lg:grid-cols-[0.72fr_1.9fr]">
          <div>
            <span className="rounded-lg bg-tint px-3 py-1 font-display text-[12.5px] font-bold text-tint-ink">{t("example.badge")}</span>
            <h2 className="mt-3 font-display text-[23px] font-extrabold leading-[1.12] tracking-[-0.02em]">{t("example.title")}</h2>
            <p className="mt-4 text-[14.5px] leading-snug text-ink/75">{t("example.lead")}</p>
          </div>
          <ExampleResult />
        </Section>

        {/* Statt Nutzerstimmen: was wir versprechen (keine erfundenen Bewertungen) */}
        <Section className="grid items-center gap-6 pt-0 lg:grid-cols-[0.72fr_1.9fr]">
          <div>
            <h2 className="font-display text-[21.5px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[23px]">{t("why.title")}</h2>
            <p className="mt-2 text-[14.5px] leading-snug text-ink/75">{t("why.lead")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {promises.map(({ icon: Icon, title, body }) => (
              <div key={title} className="card flex flex-col p-5">
                <Icon className="size-7 text-brand" strokeWidth={1.75} aria-hidden />
                <p className="mt-2 flex-1 text-[14px] leading-snug">{body}</p>
                <p className="mt-4 flex items-center gap-2 font-display text-[14.5px] font-bold">
                  {title} <CheckDot />
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Preise */}
        <Section id="preise">
          <div className="text-center">
            <h2 className="font-display text-[24.5px] font-extrabold tracking-[-0.02em] sm:text-[31px]">{t("pricing.title")}</h2>
            <p className="mt-2 text-[15.5px] text-ink/75">{t("pricing.lead")}</p>
          </div>
          <div className="mx-auto mt-5 grid max-w-3xl gap-5 md:grid-cols-2">
            <div className="card flex flex-col p-5">
              <h3 className="font-display text-lg font-bold">{t("pricing.freeName")}</h3>
              <p className="mt-3"><span className="font-display text-3xl font-extrabold">{t("pricing.freePrice")}</span> <span className="text-ink/75">{t("pricing.freePeriod")}</span></p>
              <ul className="mt-4 flex-1 space-y-1.5 text-[15.5px]">
                {[t("pricing.freeF1"), t("pricing.freeF2"), t("pricing.freeF3")].map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-go" aria-hidden /> {f}</li>
                ))}
              </ul>
              <div className="mt-5"><InstallButton /></div>
            </div>
            <div className="card relative flex flex-col border-2 border-brand p-5">
              <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-brand-ink">{t("pricing.proBadge")}</span>
              <h3 className="font-display text-lg font-bold">{t("pricing.proName")}</h3>
              <p className="mt-3"><span className="font-display text-3xl font-extrabold">{t("pricing.proPrice")}</span> <span className="text-ink/75">{t("pricing.proPeriod")}</span></p>
              <ul className="mt-4 flex-1 space-y-1.5 text-[15.5px]">
                {[t("pricing.proF1"), t("pricing.proF2"), t("pricing.proF3"), t("pricing.proF4")].map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-go" aria-hidden /> {f}</li>
                ))}
              </ul>
              <Link href="/account" className="btn btn-primary mt-5 self-start">{t("pricing.proCta")}</Link>
            </div>
          </div>
          <div className="card mx-auto mt-5 flex max-w-3xl flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 font-display text-[16.5px] font-bold"><Sparkles className="size-5 text-brand" aria-hidden /> {t("pricing.singleTitle")}</h3>
              <p className="mt-1 text-[14.5px] leading-snug text-ink/75">{t("pricing.singleBody")}</p>
            </div>
            <Link href="/account#einzelanalyse" className="btn btn-ghost shrink-0 self-start sm:self-center">{t("pricing.singleCta")}</Link>
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-ink/75">{t("pricing.note")}</p>
        </Section>

        {/* FAQ + Kontakt */}
        <Section id="fragen" className="grid items-start gap-6 pb-14 lg:grid-cols-[1fr_0.95fr]">
          <div>
            <h2 className="font-display text-[21.5px] font-extrabold tracking-[-0.02em]">{t("faq.title")}</h2>
            <div className="mt-3 space-y-1.5">
              {faq.map(({ q, a }) => (
                <details key={q} className="group rounded-lg border border-line bg-surface px-4 py-2 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold">
                    {q}
                    <ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-1.5 pb-1 text-[13px] leading-snug text-ink/75">{a}</p>
                </details>
              ))}
            </div>
            <Link href="/help" className="mt-3 inline-flex items-center gap-1 text-[14px] font-bold text-brand hover:underline">
              {t("faq.more")} <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(120deg,var(--band-a)_0%,var(--band-b)_100%)] p-7 lg:mt-10">
            <Image src="/design/contact-chat.webp" alt="" width={214} height={190} className="art absolute right-5 top-6 w-24 sm:w-28" />
            <h2 className="max-w-[70%] font-display text-[21.5px] font-extrabold leading-[1.15] tracking-[-0.02em] sm:text-[23px]">{t("contact.title")}</h2>
            <p className="mt-3 max-w-[80%] text-[14px] leading-snug text-ink/85">{t("contact.lead")}</p>
            <Link href="/contact" className="btn btn-primary mt-5 rounded-xl px-6 font-display">
              <Mail className="size-5" aria-hidden /> {t("contact.button")}
            </Link>
          </div>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
