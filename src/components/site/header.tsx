import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { InstallButton } from "./install-button";
import { Logo } from "./logo";

export async function SiteHeader({ minimal = false }: { minimal?: boolean }) {
  const t = await getTranslations("nav");
  const user = minimal ? null : await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Anzeigencheck">
          <Logo />
        </Link>
        {!minimal && (
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
            <Link href="/#so-gehts" className="hover:text-ink">{t("how")}</Link>
            <Link href="/#pruefungen" className="hover:text-ink">{t("checks")}</Link>
            <Link href="/#preise" className="hover:text-ink">{t("pricing")}</Link>
            <Link href="/#fragen" className="hover:text-ink">{t("faq")}</Link>
          </nav>
        )}
        <div className="flex items-center gap-2">
          <Link href={user ? "/account" : "/login"} className="btn btn-ghost text-sm">
            {user ? t("account") : t("login")}
          </Link>
          {!minimal && (
            <span className="hidden lg:inline-flex">
              <InstallButton />
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
