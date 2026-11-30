import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "./logo";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <Logo />
          <p className="mt-3 text-sm text-muted">{t("disclaimer")}</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          <Link href="/imprint" className="hover:text-ink">{t("imprint")}</Link>
          <Link href="/privacy" className="hover:text-ink">{t("privacy")}</Link>
          <Link href="/" locale="de" className="hover:text-ink">Deutsch</Link>
          <Link href="/" locale="en" className="hover:text-ink">English</Link>
        </nav>
      </div>
    </footer>
  );
}
