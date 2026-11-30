import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Check, CreditCard, ImageIcon, MessagesSquare, Search, Sparkles, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Swoosh } from "./illustrations";

/** Heading with the green accent word and the hand-drawn underline. */
export function AccentHeading({ before, accent, after = "", as: Tag = "h2", className = "", accentClass = "text-brand" }: {
  before: string;
  accent: string;
  after?: string;
  as?: "h1" | "h2";
  className?: string;
  accentClass?: string;
}) {
  return (
    <Tag className={`font-display font-extrabold tracking-[-0.02em] ${className}`}>
      {before}{" "}
      <span className={`relative inline-block whitespace-nowrap ${accentClass}`}>
        {accent}
        <Swoosh className="absolute -bottom-[0.18em] left-[4%] h-[0.22em] w-[92%]" />
      </span>
      {after}
    </Tag>
  );
}

/** "Was wird geprüft?": the six real parts of a check, as compact tiles. */
export async function CheckTiles() {
  const t = await getTranslations("checks");
  const tiles = [
    { icon: CreditCard, title: t("patternsT"), body: t("patternsB") },
    { icon: UserRound, title: t("sellerT"), body: t("sellerB") },
    { icon: ImageIcon, title: t("imageT"), body: t("imageB") },
    { icon: Search, title: t("textT"), body: t("textB") },
    { icon: MessagesSquare, title: t("chatT"), body: t("chatB") },
    { icon: Sparkles, title: t("aiT"), body: t("aiB") },
  ];
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[0.95fr_2.2fr]">
      <div className="lg:pt-6">
        <AccentHeading before={t("titleBefore")} accent={t("titleAccent")} className="text-[28px] leading-tight" />
        <p className="mt-5 text-[14.5px] leading-relaxed text-ink/75">{t("lead")}</p>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card flex gap-3 rounded-xl p-3">
            <Icon className="mt-0.5 size-8 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
            <div>
              <h3 className="font-display text-[14.5px] font-bold leading-snug">{title}</h3>
              <p className="mt-1 text-[12px] leading-snug text-ink/75">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Dark closing banner with the shield ("Jetzt Anzeige prüfen und sicher handeln."). */
export async function CtaBanner() {
  const t = await getTranslations("cta");
  return (
    <section className="mx-auto max-w-[1024px] px-4 py-10 sm:px-9">
      <div className="bg-hero-glow relative flex flex-col items-center gap-6 overflow-hidden rounded-2xl px-6 py-7 text-center md:flex-row md:gap-8 md:px-10 md:text-left">
        <Image src="/design/cta-shield.webp" alt="" width={340} height={270} className="art w-40 shrink-0 [mask-image:radial-gradient(closest-side,#000_70%,transparent)]" />
        <h2 className="flex-1 font-display text-[26px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white sm:text-[30px] md:border-l md:border-white/25 md:pl-10">
          {t("titleBefore")}{" "}
          <span className="relative inline-block whitespace-nowrap text-accent">
            {t("titleAccent")}
            <Swoosh className="absolute -bottom-[0.18em] left-[4%] h-[0.22em] w-[92%]" />
          </span>
        </h2>
        <div className="flex flex-col items-center gap-3">
          <Link href="/check" className="btn btn-primary rounded-xl px-8 py-3.5 font-display text-[16.5px] ring-2 ring-white/80">
            <Search className="size-5" aria-hidden /> {t("button")}
          </Link>
          <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[14px] font-semibold text-white/90">
            <span className="flex items-center gap-1.5"><Check className="size-4 text-accent" aria-hidden /> {t("noAccount")}</span>
            <span className="flex items-center gap-1.5"><Check className="size-4 text-accent" aria-hidden /> {t("noStorage")}</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export function Section({ id, className = "", children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`mx-auto max-w-[1024px] scroll-mt-24 px-4 py-5 sm:px-9 ${className}`}>
      {children}
    </section>
  );
}

/** Green round check used in bullet rows. */
export function CheckDot({ className = "" }: { className?: string }) {
  return (
    <span className={`grid size-5 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#3cc96b] to-[#16a043] text-white ${className}`}>
      <Check className="size-3.5" strokeWidth={3} aria-hidden />
    </span>
  );
}
