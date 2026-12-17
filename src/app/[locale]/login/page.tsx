import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { LogoMark } from "@/components/site/logo";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { turnstileConfigured, turnstileSiteKey } from "@/lib/turnstile/verify";
import { LoginForm } from "./login-form";

/** Sign-in pages stay out of the index. */
export const metadata = { robots: { index: false, follow: true } };

export const dynamic = "force-dynamic";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; expired?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const next = safeNext(sp.next) ?? `/${locale}/account`;
  if (await getCurrentUser()) redirect({ href: next.replace(/^\/(de|en)/, "") || "/account", locale });

  const t = await getTranslations("auth");
  const configured = supabasePublicConfig() !== null;

  return (
    <>
      <SiteHeader minimal />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-16">
        <LogoMark className="size-12" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("lead")}</p>
        {sp.expired && <p className="mt-6 rounded-xl border border-wait/40 bg-wait/10 p-3 text-sm">{t("expired")}</p>}
        <div className="mt-8">
          {configured ? (
            <LoginForm next={next} siteKey={turnstileConfigured() ? turnstileSiteKey() : ""} />
          ) : (
            <p className="rounded-xl border border-line bg-soft p-4 text-sm text-muted">{t("notConfigured")}</p>
          )}
        </div>
        <p className="mt-8 text-sm text-muted">{t("why")}</p>
      </main>
      <SiteFooter />
    </>
  );
}
