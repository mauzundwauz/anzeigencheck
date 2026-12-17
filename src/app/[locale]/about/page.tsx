import Image from "next/image";
import { pageAlternates } from "@/lib/seo/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Crosshair, Handshake, Heart, Leaf, UsersRound } from "lucide-react";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Swoosh } from "@/components/site/illustrations";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("metaTitle"), description: t("lead"), alternates: pageAlternates(locale, "/about") };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const cards = [
    { icon: Crosshair, title: t("goalT"), body: t("goalB") },
    { icon: UsersRound, title: t("approachT"), body: t("approachB") },
    { icon: Heart, title: t("claimT"), body: t("claimB") },
  ];
  return (
    <>
      <SiteHeader />
      <main className="bg-[radial-gradient(60%_45%_at_85%_10%,var(--band-a)_0%,transparent_70%)]">
        <section className="mx-auto grid max-w-[1024px] items-center gap-8 px-4 pt-10 sm:px-6 md:grid-cols-[1.2fr_1fr]">
          <div className="pb-6">
            <span className="rounded-lg bg-tint px-3 py-1 font-display text-[12.5px] font-bold text-tint-ink">{t("badge")}</span>
            <h1 className="mt-5 font-display text-[34px] font-extrabold leading-[1.12] tracking-[-0.02em] sm:text-[42px]">
              {t("titleLead")}
              <br />
              {t("titleBefore")}{" "}
              <span className="relative inline-block whitespace-nowrap text-brand">
                {t("titleAccent")}
                <Swoosh className="absolute -bottom-[0.18em] left-[4%] h-[0.22em] w-[92%]" />
              </span>
              <br />
              {t("titleAfter")}
            </h1>
            <p className="mt-6 max-w-[34rem] text-[16.5px] leading-snug text-ink/85">{t("lead")}</p>
            <p className="mt-4 max-w-[34rem] text-[14.5px] leading-snug text-ink/75">{t("body")}</p>
          </div>
          <Image src="/design/check-phone.webp" alt="" width={720} height={500} priority className="art w-full [mask-image:radial-gradient(ellipse_70%_75%_at_55%_45%,#000_70%,transparent_100%)]" />
        </section>

        <section className="mx-auto grid max-w-[1024px] gap-5 px-4 py-10 sm:px-6 md:grid-cols-3">
          {cards.map(({ icon: Icon, title, body }) => (
            <div key={title} className="card rounded-2xl px-6 py-7 text-center">
              <Icon className="mx-auto size-10 text-brand" strokeWidth={1.75} aria-hidden />
              <h2 className="mt-3 font-display text-[18px] font-bold">{title}</h2>
              <p className="mt-1.5 text-[14.5px] leading-snug text-ink/80">{body}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto max-w-[1024px] px-4 pb-16 sm:px-6">
          <div className="relative flex items-center gap-6 overflow-hidden rounded-2xl bg-[linear-gradient(90deg,var(--band-a)_0%,var(--band-b)_100%)] px-6 py-7 sm:px-8">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-sm">
              <Leaf className="size-8" strokeWidth={1.75} aria-hidden />
            </span>
            <div className="flex-1">
              <h2 className="font-display text-[19.5px] font-extrabold tracking-[-0.02em]">{t("independentT")}</h2>
              <p className="mt-1 max-w-[42rem] text-[14.5px] leading-snug text-ink/80">{t("independentB")}</p>
            </div>
            <Handshake className="hidden size-24 shrink-0 text-brand/40 sm:block" strokeWidth={1.25} aria-hidden />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
