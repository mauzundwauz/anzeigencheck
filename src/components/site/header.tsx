import { getTranslations } from "next-intl/server";
import { Menu, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "./logo";
import { NavLinks, type NavItem } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader({ minimal = false }: { minimal?: boolean }) {
  const t = await getTranslations("nav");
  const user = minimal ? null : await getCurrentUser();
  const items: NavItem[] = [
    { href: "/", label: t("start") },
    { href: "/check", label: t("check") },
    { href: "/how-it-works", label: t("how") },
    { href: "/#preise", label: t("pricing") },
    { href: "/help", label: t("help") },
  ];
  const account = (
    <Link href={user ? "/account" : "/login"} className="btn btn-ghost whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] shadow-sm">
      <UserRound className="size-4" aria-hidden /> {user ? t("account") : t("login")}
    </Link>
  );
  return (
    <header className="sticky top-0 z-30 bg-bg/95 shadow-[0_1px_0_rgba(0,0,0,.04)] backdrop-blur">
      <div className="mx-auto flex h-[3.4rem] max-w-[1024px] items-center justify-between gap-3 px-4 sm:px-9">
        <Link href="/" aria-label="Anzeigenlupe" className="shrink-0">
          <Logo />
        </Link>
        {!minimal && (
          <nav className="hidden items-center gap-1 lg:flex" aria-label={t("menu")}>
            <NavLinks items={items} variant="bar" />
          </nav>
        )}
        <div className="flex items-center gap-2">
          <ThemeToggle label={t("themeToggle")} />
          <span className="hidden sm:inline-flex">{account}</span>
          {!minimal && (
            <Link href="/check" className="btn btn-primary hidden whitespace-nowrap rounded-lg px-4 py-2 text-[13px] sm:inline-flex">
              {t("tryFree")}
            </Link>
          )}
          {!minimal && (
            <details className="group relative lg:hidden">
              <summary className="btn btn-ghost list-none px-3 py-2" aria-label={t("menu")}>
                <Menu className="size-5" aria-hidden />
              </summary>
              <nav className="card absolute right-0 top-12 w-64 p-2" aria-label={t("menu")}>
                <NavLinks items={items} variant="menu" />
                <div className="mt-2 grid gap-2 border-t border-line p-2 sm:hidden">
                  {account}
                  <Link href="/check" className="btn btn-primary text-sm">{t("tryFree")}</Link>
                </div>
              </nav>
            </details>
          )}
          {minimal && <span className="sm:hidden">{account}</span>}
        </div>
      </div>
    </header>
  );
}
