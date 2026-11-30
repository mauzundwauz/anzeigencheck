import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Check, CreditCard, ImageIcon, MessagesSquare, Search, Sparkles, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Shield, Sparks, Swoosh } from "./illustrations";
import { InstallButton } from "./install-button";

/** Heading with the green accent word and the hand-drawn underline. */
export function AccentHeading({ before, accent, after = "", as: Tag = "h2", className = "" }: {
  before: string;
  accent: string;
  after?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Tag className={`font-extrabold tracking-tight ${className}`}>
      {before}{" "}
      <span className="relative inline-block whitespace-nowrap text-brand">
        {accent}
        <Swoosh className="absolute -bottom-2 left-0 h-3 w-full" />
      </span>
      {after}
    </Tag>
  );
}

/** "Was wird geprüft?": the six real parts of a check. */
export async function CheckTiles() {
  const t = await getTranslations("checks");
  const tiles = [
    { icon: ImageIcon, title: t("imageT"), body: t("imageB") },
    { icon: Search, title: t("textT"), body: t("textB") },
    { icon: CreditCard, title: t("patternsT"), body: t("patternsB") },
    { icon: UserRound, title: t("sellerT"), body: t("sellerB") },
    { icon: MessagesSquare, title: t("chatT"), body: t("chatB") },
    { icon: Sparkles, title: t("aiT"), body: t("aiB") },
  ];
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[0.8fr_2fr]">
      <div>
        <AccentHeading before={t("titleBefore")} accent={t("titleAccent")} className="text-3xl sm:text-4xl" />
        <p className="mt-5 leading-relaxed text-muted">{t("lead")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card flex gap-3.5 p-5">
            <Icon className="mt-0.5 size-7 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Dark closing banner with the shield. */
export async function CtaBanner() {
  const t = await getTranslations("cta");
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="bg-hero-glow relative flex flex-col items-center gap-8 overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-10 md:flex-row md:text-left">
        <div className="relative shrink-0">
          <Shield className="size-28" />
          <Sparks className="absolute -right-6 -top-2 size-10" />
        </div>
        <div className="flex-1 md:border-l md:border-white/20 md:pl-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t("titleBefore")} <span className="text-accent">{t("titleAccent")}</span>
          </h2>
          <p className="mt-2 text-hero-ink/80">{t("lead")}</p>
        </div>
        <div className="flex flex-col items-center gap-3 md:items-start">
          <InstallButton size="lg" />
          <Link href="/check" className="btn btn-light px-5 py-3 text-base">{t("textCheck")}</Link>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-hero-ink/85">
            <span className="flex items-center gap-1"><Check className="size-4 text-accent" aria-hidden /> {t("noAccount")}</span>
            <span className="flex items-center gap-1"><Check className="size-4 text-accent" aria-hidden /> {t("noStorage")}</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export function Section({ id, className = "", children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 ${className}`}>
      {children}
    </section>
  );
}
