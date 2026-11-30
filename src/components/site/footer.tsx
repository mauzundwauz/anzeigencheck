import { getTranslations } from "next-intl/server";
import { Globe } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { contactEmail } from "@/lib/store";
import { Logo } from "./logo";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const mail = contactEmail();
  const col = "text-sm text-hero-ink/75 hover:text-white";
  return (
    <footer className="mt-auto bg-hero text-hero-ink">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo onDark />
          <p className="mt-4 text-sm leading-relaxed text-hero-ink/80">{t("tagline")}</p>
          <p className="mt-3 text-xs leading-relaxed text-hero-ink/60">{t("disclaimer")}</p>
        </div>
        <nav aria-label={t("navigation")}>
          <p className="font-bold text-white">{t("navigation")}</p>
          <ul className="mt-3 space-y-2">
            <li><Link href="/" className={col}>{nav("start")}</Link></li>
            <li><Link href="/check" className={col}>{nav("check")}</Link></li>
            <li><Link href="/how-it-works" className={col}>{nav("how")}</Link></li>
            <li><Link href="/#preise" className={col}>{nav("pricing")}</Link></li>
            <li><Link href="/#fragen" className={col}>{nav("faq")}</Link></li>
          </ul>
        </nav>
        <nav aria-label={t("legal")}>
          <p className="font-bold text-white">{t("legal")}</p>
          <ul className="mt-3 space-y-2">
            <li><Link href="/imprint" className={col}>{t("imprint")}</Link></li>
            <li><Link href="/privacy" className={col}>{t("privacy")}</Link></li>
            <li><Link href="/privacy#s8" className={col}>{t("aiNotice")}</Link></li>
          </ul>
        </nav>
        <div>
          <p className="font-bold text-white">{t("contact")}</p>
          <ul className="mt-3 space-y-2">
            <li>
              {mail ? (
                <a href={`mailto:${mail}`} className={col}>{mail}</a>
              ) : (
                <Link href="/imprint" className={col}>{t("contactImprint")}</Link>
              )}
            </li>
            <li><Link href="/login" className={col}>{nav("login")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/10 px-4 py-5 text-xs text-hero-ink/70 sm:px-6">
        <p>{t("copyright", { year: new Date().getFullYear() })}</p>
        <div className="flex items-center gap-1 rounded-full border border-white/20 px-3 py-1">
          <Globe className="size-3.5" aria-hidden />
          <Link href="/" locale="de" className="px-1 font-semibold hover:text-white">DE</Link>
          <span aria-hidden>·</span>
          <Link href="/" locale="en" className="px-1 font-semibold hover:text-white">EN</Link>
        </div>
      </div>
    </footer>
  );
}
