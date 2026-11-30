import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, Check, ChevronRight, Layers, Lightbulb, Lock, MessageCircleMore, Puzzle, Scale, Search, ShieldCheck, ShieldHalf, Zap, EyeOff } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ExampleResult, LaptopMock } from "@/components/site/example-result";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { InstallButton } from "@/components/site/install-button";
import { CheckTiles, CtaBanner, Section } from "@/components/site/sections";
import { Swoosh } from "@/components/site/illustrations";
import { contactEmail } from "@/lib/store";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const mail = contactEmail();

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
  const why = [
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
        <section className="bg-hero-glow">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 md:pt-14 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/15">
                <BadgeCheck className="size-4 text-accent" aria-hidden /> {t("hero.eyebrow")}
              </p>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
                {t("hero.title")}{" "}
                <span className="relative inline-block whitespace-nowrap text-accent">
                  {t("hero.titleAccent")}
                  <Swoosh className="absolute -bottom-2 left-0 h-3 w-full" />
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-hero-ink/90">{t("hero.lead")}</p>
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-white">
                {[t("hero.point1"), t("hero.point2"), t("hero.point3")].map((x) => (
                  <li key={x} className="flex items-center gap-1.5">
                    <span className="grid size-5 place-items-center rounded-full bg-brand"><Check className="size-3.5" aria-hidden /></span> {x}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3 rounded-2xl bg-white/95 p-2 shadow-xl sm:inline-flex">
                <InstallButton size="lg" />
                <Link href="/check" className="btn px-5 py-3.5 text-base text-hero hover:bg-soft">
                  <Search className="size-4" aria-hidden /> {t("hero.textCheck")}
                </Link>
              </div>
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-hero-ink/80">
                <Lock className="size-4" aria-hidden /> {t("hero.trust1")} <span aria-hidden>|</span> {t("hero.trust2")} <span aria-hidden>|</span> {t("hero.trust3")}
              </p>
            </div>
            <LaptopMock />
          </div>
        </section>

        {/* So hilft dir Anzeigenlupe */}
        <Section className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("helps.titleBefore")} Anzeigen<span className="text-brand">lupe</span>{t("helps.titleAfter")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted">{t("helps.lead")}</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {helps.map(({ icon: Icon, title, body }) => (
              <div key={title} className="card px-4 py-6">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-soft text-brand">
                  <Icon className="size-7" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* 3 Schritte */}
        <section id="so-gehts" className="mx-auto max-w-6xl scroll-mt-24 px-4 sm:px-6">
          <div className="grid items-center gap-8 rounded-3xl bg-soft px-6 py-8 lg:grid-cols-[0.9fr_2.6fr]">
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{t("how.title")}</h2>
            <ol className="grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="relative flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-extrabold text-brand-ink">{i + 1}</span>
                  <div>
                    <Icon className="size-7 text-brand" strokeWidth={1.75} aria-hidden />
                    <h3 className="mt-2 font-bold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
                  </div>
                  {i < 2 && <ChevronRight className="absolute -right-4 top-8 hidden size-5 text-muted md:block" aria-hidden />}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Beispielergebnis */}
        <Section className="grid items-center gap-10 lg:grid-cols-[0.8fr_2fr]">
          <div>
            <span className="rounded-full bg-soft px-3 py-1 text-sm font-bold text-brand">{t("example.badge")}</span>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{t("example.title")}</h2>
            <p className="mt-4 leading-relaxed text-muted">{t("example.lead")}</p>
          </div>
          <ExampleResult />
        </Section>

        {/* Funktionen */}
        <Section id="funktionen">
          <CheckTiles />
        </Section>

        {/* Warum (instead of testimonials: no invented reviews) */}
        <Section className="grid items-start gap-8 lg:grid-cols-[0.8fr_2fr]">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">{t("why.title")}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t("why.lead")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {why.map(({ icon: Icon, title, body }) => (
              <div key={title} className="card p-6">
                <Icon className="size-7 text-brand" strokeWidth={1.75} aria-hidden />
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Preise */}
        <Section id="preise">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("pricing.title")}</h2>
            <p className="mt-3 text-muted">{t("pricing.lead")}</p>
          </div>
          <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
            <div className="card flex flex-col p-7">
              <h3 className="text-lg font-bold">{t("pricing.freeName")}</h3>
              <p className="mt-3"><span className="text-4xl font-extrabold">{t("pricing.freePrice")}</span> <span className="text-muted">{t("pricing.freePeriod")}</span></p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {[t("pricing.freeF1"), t("pricing.freeF2"), t("pricing.freeF3")].map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-go" aria-hidden /> {f}</li>
                ))}
              </ul>
              <div className="mt-7"><InstallButton /></div>
            </div>
            <div className="card relative flex flex-col border-2 border-brand p-7">
              <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-brand-ink">{t("pricing.proBadge")}</span>
              <h3 className="text-lg font-bold">{t("pricing.proName")}</h3>
              <p className="mt-3"><span className="text-4xl font-extrabold">{t("pricing.proPrice")}</span> <span className="text-muted">{t("pricing.proPeriod")}</span></p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {[t("pricing.proF1"), t("pricing.proF2"), t("pricing.proF3"), t("pricing.proF4")].map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-go" aria-hidden /> {f}</li>
                ))}
              </ul>
              <Link href="/account" className="btn btn-primary mt-7 self-start">{t("pricing.proCta")}</Link>
            </div>
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-muted">{t("pricing.note")}</p>
        </Section>

        {/* FAQ + Kontakt */}
        <Section id="fragen" className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">{t("faq.title")}</h2>
            <div className="mt-6 space-y-2">
              {faq.map(({ q, a }) => (
                <details key={q} className="group rounded-xl border border-line bg-surface px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {q}
                    <ChevronRight className="size-4 shrink-0 text-muted transition group-open:rotate-90" aria-hidden />
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-soft to-[#cdeedb] p-8 dark:to-[#163a27]">
            <MessageCircleMore className="absolute -right-3 -top-3 size-28 rotate-12 text-brand/25" aria-hidden />
            <h2 className="relative text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{t("contact.title")}</h2>
            <p className="relative mt-3 text-muted">{t("contact.lead")}</p>
            {mail ? (
              <a href={`mailto:${mail}`} className="btn btn-primary relative mt-6">{t("contact.button")}</a>
            ) : (
              <Link href="/imprint" className="btn btn-primary relative mt-6">{t("contact.button")}</Link>
            )}
          </div>
        </Section>

        <CtaBanner />
      </main>
      <SiteFooter />
    </>
  );
}
