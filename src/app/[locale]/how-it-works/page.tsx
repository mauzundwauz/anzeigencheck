import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight, MousePointer2, Puzzle, Settings } from "lucide-react";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Sparks, Swoosh } from "@/components/site/illustrations";
import { CheckDot, CheckTiles, CtaBanner, Section } from "@/components/site/sections";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "howPage" });
  return { title: t("metaTitle"), description: t("lead") };
}

/** Step 1 art: a browser bar with the extension icon being clicked (no link pasting). */
function InstallArt({ label }: { label: string }) {
  return (
    <div className="relative mx-auto flex w-full max-w-[17rem] items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-[0_10px_24px_-10px_rgba(1,45,43,.25)]" aria-hidden>
      <Puzzle className="size-5 text-brand" />
      <span className="flex-1 truncate text-[12.5px] text-ink/80">{label}</span>
      <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-b from-[#13a947] to-[#038129] text-white"><Puzzle className="size-4" /></span>
      <MousePointer2 className="absolute -bottom-6 right-1 size-8 fill-[#13a947] text-[#038129]" />
      <Sparks className="absolute -right-6 -top-1 size-8" />
    </div>
  );
}

export default async function HowItWorksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("howPage");
  const steps = [
    { n: 1, title: t("s1t"), body: t("s1b"), art: <InstallArt label={t("s1art")} /> },
    { n: 2, title: t("s2t"), body: t("s2b"), art: <Image src="/design/step-analyse.webp" alt="" width={460} height={250} className="mx-auto w-52" /> },
    { n: 3, title: t("s3t"), body: t("s3b"), art: <Image src="/design/step-result.webp" alt="" width={510} height={254} className="mx-auto w-56" /> },
  ];

  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-hero-glow overflow-hidden">
          <div className="mx-auto grid max-w-[1024px] items-center gap-6 px-4 pt-8 sm:px-6 lg:grid-cols-[1.2fr_0.9fr]">
            <div className="pb-10">
              <p className="inline-flex items-center gap-2 rounded-lg bg-[#0e6b4a]/70 px-3 py-1.5 font-display text-[14.5px] font-semibold text-white">
                <Settings className="size-5" aria-hidden /> {t("eyebrow")}
              </p>
              <h1 className="mt-5 font-display text-[29.5px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white sm:text-[36px]">
                {t("title")}{" "}
                <span className="relative inline-block whitespace-nowrap text-accent">
                  {t("titleAccent")}
                  <Swoosh className="absolute -bottom-[0.2em] left-[4%] h-[0.22em] w-[92%]" />
                </span>
              </h1>
              <p className="mt-6 max-w-[36rem] text-[17px] leading-snug text-white/90">{t("lead")}</p>
              <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[15.5px] font-semibold text-white">
                {[t("p1"), t("p2"), t("p3")].map((x) => (
                  <li key={x} className="flex items-center gap-2"><CheckDot className="size-6" /> {x}</li>
                ))}
              </ul>
            </div>
            <Image
              src="/design/hero-laptop.webp"
              alt=""
              width={1008}
              height={760}
              priority
              className="w-full [mask-image:radial-gradient(ellipse_72%_70%_at_52%_50%,#000_72%,transparent_100%)]"
            />
          </div>
        </section>

        <Section className="text-center">
          <h2 className="font-display text-[28px] font-extrabold tracking-[-0.02em] sm:text-[33px]">{t("stepsTitle")}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-[15.5px] leading-snug text-ink/80">{t("stepsLead")}</p>
          <ol className="mt-9 grid gap-8 text-left md:grid-cols-3 md:gap-10">
            {steps.map(({ n, title, body, art }) => (
              <li key={n} className="card relative flex flex-col rounded-2xl bg-[linear-gradient(180deg,#ffffff_0%,#effaf3_100%)] px-6 pb-8 pt-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#13a947] to-[#038129] font-display text-[16.5px] font-bold text-white">{n}</span>
                  <h3 className="font-display text-[17px] font-bold">{title}</h3>
                </div>
                <p className="mt-2 pl-12 text-[14px] leading-snug text-ink/80">{body}</p>
                <div className="mt-auto pt-6">{art}</div>
                {n < 3 && <ChevronRight className="absolute -right-8 top-1/3 hidden size-7 text-brand md:block" strokeWidth={2.5} aria-hidden />}
              </li>
            ))}
          </ol>
        </Section>

        <Section id="pruefung">
          <CheckTiles />
        </Section>

        <section className="mx-auto max-w-[1024px] px-4 sm:px-9">
          <div className="grid items-center gap-6 rounded-2xl bg-[linear-gradient(90deg,#e6f7ec_0%,#f1fbf5_100%)] px-6 py-6 md:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className="font-display text-[21.5px] font-extrabold leading-tight tracking-[-0.02em]">{t("platformsTitle")}</h2>
              <p className="mt-1.5 text-[14px] leading-snug text-ink/80">{t("platformsLead")}</p>
            </div>
            <ul className="flex flex-wrap gap-2.5 md:flex-nowrap md:justify-end">
              <li className="flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3.5 font-display font-bold shadow-sm">
                <span className="size-2.5 rounded-full bg-go" aria-hidden /> Kleinanzeigen <span className="text-xs font-semibold text-brand">{t("live")}</span>
              </li>
              {["Vinted", "willhaben"].map((name) => (
                <li key={name} className="flex items-center gap-2 rounded-xl border border-line bg-white/70 px-5 py-3.5 font-display font-bold text-ink/60 shadow-sm">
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
