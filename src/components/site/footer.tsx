import { getTranslations } from "next-intl/server";
import { Globe } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { InstallButton } from "./install-button";
import { Logo } from "./logo";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const col = "whitespace-nowrap text-[14px] text-white/85 hover:text-accent";
  const head = "font-display text-[14px] font-bold text-white";
  return (
    <footer className="mt-auto bg-[linear-gradient(180deg,#013a36_0%,#012826_100%)] text-white">
      <div className="mx-auto grid max-w-[1024px] gap-10 px-4 pb-8 pt-12 sm:px-6 lg:grid-cols-[1.2fr_2.2fr_1.1fr] lg:gap-0">
        <div className="lg:border-r lg:border-white/15 lg:pr-8">
          <Logo onDark />
          <p className="mt-4 text-[14px] leading-relaxed text-white/85">{t("tagline")}</p>
          <p className="mt-3 text-xs leading-relaxed text-white/55">{t("disclaimer")}</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:px-8">
          <nav aria-label={t("navigation")}>
            <p className={head}>{t("navigation")}</p>
            <ul className="mt-3 space-y-1.5">
              <li><Link href="/" className={col}>{nav("start")}</Link></li>
              <li><Link href="/check" className={col}>{nav("check")}</Link></li>
              <li><Link href="/how-it-works" className={col}>{nav("how")}</Link></li>
                            <li><Link href="/#preise" className={col}>{nav("pricing")}</Link></li>
              <li><Link href="/about" className={col}>{nav("about")}</Link></li>
              <li><Link href="/contact" className={col}>{nav("contact")}</Link></li>
            </ul>
          </nav>
          <nav aria-label={t("legal")}>
            <p className={head}>{t("legal")}</p>
            <ul className="mt-3 space-y-1.5">
              <li><Link href="/imprint" className={col}>{t("imprint")}</Link></li>
              <li><Link href="/privacy" className={col}>{t("privacy")}</Link></li>
              <li><Link href="/privacy#s8" className={col}>{t("aiNotice")}</Link></li>
              <li><Link href="/terms" className={col}>{t("terms")}</Link></li>
              <li><Link href="/withdrawal" className={col}>{t("withdrawal")}</Link></li>
            </ul>
            {/* § 312k BGB and § 356a BGB: always reachable, without login */}
            <ul className="mt-4 space-y-2">
              <li><Link href="/cancel" className="inline-block whitespace-nowrap rounded-full border border-white/50 px-3 py-1 text-[13px] font-bold text-white hover:border-accent hover:text-accent">{t("cancel")}</Link></li>
              <li><Link href="/withdraw" className="inline-block whitespace-nowrap rounded-full border border-white/50 px-3 py-1 text-[13px] font-bold text-white hover:border-accent hover:text-accent">{t("withdraw")}</Link></li>
            </ul>
          </nav>
          <nav aria-label={t("service")}>
            <p className={head}>{t("service")}</p>
            <ul className="mt-3 space-y-1.5">
              <li><Link href="/help" className={col}>{t("help")}</Link></li>
              <li>
                <Link href="/contact" className={col}>{t("contact")}</Link>
              </li>
              <li><Link href="/account" className={col}>{nav("account")}</Link></li>
            </ul>
          </nav>
        </div>
        <div className="lg:border-l lg:border-white/15 lg:pl-8">
          <p className={head}>{t("extTitle")}</p>
          <p className="mt-3 text-[14px] leading-relaxed text-white/85">{t("extBody")}</p>
          <div className="mt-4"><InstallButton /></div>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1024px] flex-wrap items-center justify-between gap-4 border-t border-white/15 px-4 py-4 text-sm text-white/80 sm:px-6">
        <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        <div className="flex items-center gap-1.5 rounded-full border border-white/40 px-3 py-1">
          <Globe className="size-4" aria-hidden />
          <Link href="/" locale="de" className="px-0.5 font-bold hover:text-accent">DE</Link>
          <span aria-hidden>·</span>
          <Link href="/" locale="en" className="px-0.5 font-bold hover:text-accent">EN</Link>
        </div>
      </div>
    </footer>
  );
}
