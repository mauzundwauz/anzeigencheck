import type { ReactNode } from "react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, Sparkles } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { isAdmin, loadAccount, loadDevices, loadUsage, type Account, type Device, type Usage } from "@/lib/account/account";
import { createClient } from "@/lib/supabase/server";
import { FREE_CHECKS_PER_DAY, PRO_AI_PER_MONTH, PRO_CHECKS_PER_MONTH } from "@/lib/usage/limit";
import { signOut } from "./actions";
import { CleanBillingParam } from "./clean-url";
import { DeviceList } from "./device-list";

/** Sign-in pages stay out of the index. */
export const metadata = { robots: { index: false, follow: true } };

export const dynamic = "force-dynamic";

export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ billing?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { billing } = await searchParams;
  const t = await getTranslations("account");
  const legal = await getTranslations("legal");
  const terms = legal.rich("consent.terms", {
    terms: (c) => <Link href="/terms" className="underline hover:text-brand">{c}</Link>,
    withdrawal: (c) => <Link href="/withdrawal" className="underline hover:text-brand">{c}</Link>,
  });
  const format = await getFormatter();

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) {
    redirect({ href: `/login?next=/${locale}/account`, locale });
    return null;
  }

  let account: Account | null = null;
  let devices: Device[] = [];
  let admin = false;
  let usage: Usage | null = null;
  try {
    [account, devices, admin, usage] = await Promise.all([loadAccount(supabase), loadDevices(supabase), isAdmin(supabase), loadUsage(supabase)]);
  } catch {
    account = null;
  }

  const isPro = account?.plan === "pro";
  // After checkout the webhook is usually faster than the redirect: then say it is active, not "soon".
  const notice =
    billing === "success" ? (isPro ? t("billingActive") : t("billingSuccess")) : billing === "credit" ? t("billingCredit") : billing === "canceled" ? t("billingCanceled") : billing === "unavailable" ? t("billingUnavailable") : billing === "consent" ? t("billingConsent") : null;

  return (
    <>
      <SiteHeader minimal />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted">{t("signedInAs", { email: user.email ?? "" })}</p>
          </div>
          <div className="flex gap-2">
            {admin && <Link href="/admin" className="btn btn-ghost text-sm">{t("admin")}</Link>}
            <form action={signOut}>
              <button type="submit" className="btn btn-ghost text-sm">{t("logout")}</button>
            </form>
          </div>
        </div>

        {billing && <CleanBillingParam />}
        {notice && <p className="mt-6 rounded-xl border border-line bg-soft p-4 text-sm" role="status">{notice}</p>}
        {!account && <p className="mt-6 rounded-xl border border-stop/40 bg-stop/10 p-4 text-sm">{t("error")}</p>}

        {account && (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-6">
                <p className="text-sm font-semibold text-muted">{t("plan")}</p>
                <p className="mt-2 flex items-center gap-2 text-2xl font-extrabold">
                  {isPro && <BadgeCheck className="size-6 text-brand" aria-hidden />}
                  {isPro ? t("planPro") : t("planFree")}
                </p>
                {isPro && account.proSource === "gift" && (
                  <p className="mt-1 text-sm text-muted">
                    {account.giftUntil
                      ? t("giftedUntil", { date: format.dateTime(new Date(account.giftUntil), { dateStyle: "long", timeZone: "Europe/Berlin" }) })
                      : t("giftedOpen")}
                  </p>
                )}
                {isPro && account.proSource !== "gift" && account.currentPeriodEnd && (
                  <p className="mt-1 text-sm text-muted">{t("renews", { date: format.dateTime(new Date(account.currentPeriodEnd), { dateStyle: "long" }) })}</p>
                )}
                {account.subscriptionStatus === "past_due" && <p className="mt-2 text-sm font-medium text-stop">{t("pastDue")}</p>}
              </div>
              {isPro ? (
                <div className="rounded-2xl border border-line bg-surface p-6">
                  <p className="text-sm font-semibold text-muted">{t("monthTitle")}</p>
                  {usage ? (
                    <>
                      <p className="mt-2 text-xl font-extrabold">{t("monthChecks", { remaining: Math.max(PRO_CHECKS_PER_MONTH - usage.checksUsed, 0), limit: PRO_CHECKS_PER_MONTH })}</p>
                      <p className="mt-1 text-xl font-extrabold">{t("monthAi", { remaining: Math.max(PRO_AI_PER_MONTH - usage.aiUsed, 0), limit: PRO_AI_PER_MONTH })}</p>
                      <p className="mt-2 text-sm text-muted">{t("monthUsed", { checks: usage.checksUsed, ai: usage.aiUsed })}</p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm font-medium text-stop">{t("usageUnavailable")}</p>
                  )}
                  <p className="mt-1 text-sm text-muted">{t("monthRenews")}</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-line bg-surface p-6">
                  <p className="text-sm font-semibold text-muted">{t("checksToday")}</p>
                  <p className="mt-2 text-2xl font-extrabold">
                    {t("checksOf", { used: account.checksToday, limit: FREE_CHECKS_PER_DAY * Math.max(account.devices, 1) })}
                  </p>
                </div>
              )}
            </div>

            {account.stripeCustomerId ? (
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                <form action="/api/billing/portal" method="post">
                  <input type="hidden" name="locale" value={locale} />
                  <button type="submit" className="btn btn-ghost text-sm">{t("manage")}</button>
                </form>
                <Link href="/cancel" className="text-sm font-semibold underline hover:text-brand">{t("cancelLink")}</Link>
                <Link href="/withdraw" className="text-sm font-semibold underline hover:text-brand">{t("withdrawLink")}</Link>
              </div>
            ) : null}

            {!isPro && (
              <form id="pro" action="/api/billing/checkout" method="post" className="mt-8 scroll-mt-24 rounded-2xl border-2 border-brand bg-surface p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="flex items-center gap-2 text-lg font-bold"><Sparkles className="size-5 text-brand" aria-hidden /> {t("upgradeTitle")}</p>
                    <p className="mt-1 text-muted">{t("upgradeLead")}</p>
                  </div>
                  <input type="hidden" name="locale" value={locale} />
                  <button type="submit" className="btn btn-primary whitespace-nowrap">{t("upgrade")}</button>
                </div>
                <Consent text={legal("consent.pro")} terms={terms} />
              </form>
            )}

            <form id="einzelanalyse" action="/api/billing/credit" method="post" className="mt-8 scroll-mt-24 rounded-2xl border border-line bg-surface p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold">{t("creditTitle")}</h2>
                  <p className="mt-1 text-sm text-muted">{t("creditLead")}</p>
                  {usage && usage.aiCredits > 0 && <p className="mt-2 text-sm font-semibold">{t("credits", { count: usage.aiCredits })}</p>}
                </div>
                <input type="hidden" name="locale" value={locale} />
                <button type="submit" className="btn btn-ghost whitespace-nowrap">{t("creditBuy")}</button>
              </div>
              <Consent text={legal("consent.single")} terms={terms} />
            </form>

            <section className="mt-10 rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-lg font-bold">{t("devicesTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{t("devicesLead")}</p>
              <div className="mt-4">
                <DeviceList devices={devices} />
              </div>
            </section>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

/** Required consent to the immediate start before checkout (§ 356 Abs. 4/5 BGB); the API checks it again. */
function Consent({ text, terms }: { text: string; terms: ReactNode }) {
  return (
    <div className="mt-4 border-t border-line pt-4 text-sm">
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="consent" value="1" required className="mt-1 size-4 shrink-0 accent-[var(--brand)]" />
        <span>{text}</span>
      </label>
      <p className="mt-2 pl-[26px] text-muted">{terms}</p>
    </div>
  );
}
