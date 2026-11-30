import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Fingerprint, MessagesSquare, Sparkles, ImageIcon, MousePointerClick, ShieldCheck, TextSearch, TriangleAlert, UserRoundX, UserSearch } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { InstallButton } from "@/components/site/install-button";
import { PanelMock } from "@/components/site/panel-mock";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { TrafficLight } from "@/components/site/logo";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  const steps = [
    { n: 1, title: t("how.s1t"), body: t("how.s1b"), light: "stop" as const },
    { n: 2, title: t("how.s2t"), body: t("how.s2b"), light: "wait" as const },
    { n: 3, title: t("how.s3t"), body: t("how.s3b"), light: "go" as const },
  ];
  const checks = [
    { icon: ImageIcon, title: t("checks.imageT"), body: t("checks.imageB") },
    { icon: TextSearch, title: t("checks.textT"), body: t("checks.textB") },
    { icon: TriangleAlert, title: t("checks.patternsT"), body: t("checks.patternsB") },
    { icon: UserSearch, title: t("checks.sellerT"), body: t("checks.sellerB") },
    { icon: MessagesSquare, title: t("checks.chatT"), body: t("checks.chatB") },
    { icon: Sparkles, title: t("checks.aiT"), body: t("checks.aiB") },
  ];
  const why = [
    { icon: MousePointerClick, title: t("why.oneT"), body: t("why.oneB") },
    { icon: UserRoundX, title: t("why.twoT"), body: t("why.twoB") },
    { icon: Fingerprint, title: t("why.threeT"), body: t("why.threeB") },
  ];
  const faq = [1, 2, 3, 4, 5, 6].map((i) => ({ q: t(`faq.q${i}`), a: t(`faq.a${i}`) }));

  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 md:pt-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
              <ShieldCheck className="size-3.5 text-brand" aria-hidden /> {t("hero.eyebrow")}
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              {t("hero.title")}
              <br />
              <span className="text-brand">{t("hero.titleAccent")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{t("hero.lead")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <InstallButton size="lg" />
              <Link href="/#so-gehts" className="btn btn-ghost px-5 py-3.5 text-base">{t("hero.secondary")}</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {[t("hero.trust1"), t("hero.trust2"), t("hero.trust3")].map((x) => (
                <li key={x} className="flex items-center gap-1.5">
                  <Check className="size-4 text-go" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
          <PanelMock />
        </section>

        {/* How it works */}
        <section id="so-gehts" className="scroll-mt-20 border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-extrabold tracking-tight">{t("how.title")}</h2>
            <p className="mt-2 text-muted">{t("how.lead")}</p>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <li key={s.n} className="rounded-2xl border border-line bg-bg p-6">
                  <div className="flex items-center gap-3">
                    <TrafficLight active={s.light} />
                    <span className="text-sm font-bold text-muted">0{s.n}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Checks */}
        <section id="pruefungen" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight">{t("checks.title")}</h2>
          <p className="mt-2 text-muted">{t("checks.lead")}</p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {checks.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-4 rounded-2xl border border-line bg-surface p-6">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-brand">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 leading-relaxed text-muted">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why */}
        <section className="bg-hero text-hero-ink">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight">{t("why.title")}</h2>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {why.map(({ icon: Icon, title, body }) => (
                <div key={title}>
                  <Icon className="size-6 text-[#5ccf93]" aria-hidden />
                  <h3 className="mt-3 text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 leading-relaxed opacity-75">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="preise" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight">{t("pricing.title")}</h2>
          <p className="mt-2 text-muted">{t("pricing.lead")}</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:max-w-4xl">
            <div className="flex flex-col rounded-2xl border border-line bg-surface p-7">
              <h3 className="text-lg font-bold">{t("pricing.freeName")}</h3>
              <p className="mt-3"><span className="text-4xl font-extrabold">{t("pricing.freePrice")}</span> <span className="text-muted">{t("pricing.freePeriod")}</span></p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {[t("pricing.freeF1"), t("pricing.freeF2"), t("pricing.freeF3")].map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-go" aria-hidden /> {f}</li>
                ))}
              </ul>
              <div className="mt-7"><InstallButton /></div>
            </div>
            <div className="relative flex flex-col rounded-2xl border-2 border-brand bg-surface p-7">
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
          <p className="mt-6 max-w-3xl text-sm text-muted">{t("pricing.note")}</p>
        </section>

        {/* FAQ */}
        <section id="fragen" className="scroll-mt-20 border-t border-line bg-surface">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
            <h2 className="text-3xl font-extrabold tracking-tight">{t("faq.title")}</h2>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {faq.map(({ q, a }) => (
                <details key={q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {q}
                    <span className="text-xl text-muted transition group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-2 leading-relaxed text-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex flex-col items-start gap-6 rounded-3xl bg-soft p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t("cta.title")}</h2>
              <p className="mt-2 text-muted">{t("cta.lead")}</p>
            </div>
            <InstallButton size="lg" />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
