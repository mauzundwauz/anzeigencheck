import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, Gift, Search } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site/header";
import { isAdmin } from "@/lib/account/account";
import {
  loadDaily,
  loadLog,
  loadOverview,
  loadUsers,
  PAGE_SIZE,
  USER_FILTERS,
  type AdminUser,
  type DayRow,
  type LogEntry,
  type Overview,
  type UserFilter,
} from "@/lib/admin/admin";
import { createClient } from "@/lib/supabase/server";
import { giftPro, revokePro } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Anzeigenlupe", robots: { index: false, follow: false } };

/** Monthly price of Pro in euros, for the revenue estimate. */
const PRO_PRICE_EUR = 4.99;
const DAYS = 30;
const NOTICES = ["gifted", "revoked", "invalid", "past", "error"] as const;

type Search = { q?: string; filter?: string; page?: string; notice?: string };

export default async function AdminPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Search> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("admin");
  const format = await getFormatter();

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) {
    redirect({ href: `/login?next=/${locale}/admin`, locale });
    return null;
  }
  // non-admins get the normal 404, the page does not reveal that it exists
  if (!(await isAdmin(supabase))) notFound();

  const query = (sp.q ?? "").trim().slice(0, 100);
  const filter: UserFilter = USER_FILTERS.includes(sp.filter as UserFilter) ? (sp.filter as UserFilter) : "all";
  const page = Math.max(0, Math.min(1000, Number.parseInt(sp.page ?? "0", 10) || 0));
  const notice = NOTICES.find((n) => n === sp.notice) ?? null;

  let overview: Overview | null = null;
  let daily: DayRow[] = [];
  let users: AdminUser[] = [];
  let total = 0;
  let log: LogEntry[] = [];
  let failed = false;
  try {
    [overview, daily, { users, total }, log] = await Promise.all([
      loadOverview(supabase),
      loadDaily(supabase, DAYS),
      loadUsers(supabase, { query, filter, page }),
      loadLog(supabase),
    ]);
  } catch {
    failed = true;
  }

  const listParams = (over: Partial<Record<"q" | "filter" | "page", string>>) => {
    const p = new URLSearchParams();
    const merged = { q: query, filter, page: String(page), ...over };
    if (merged.q) p.set("q", merged.q);
    if (merged.filter && merged.filter !== "all") p.set("filter", merged.filter);
    if (merged.page && merged.page !== "0") p.set("page", merged.page);
    return p.toString() ? `?${p.toString()}` : "";
  };
  const backTo = listParams({});
  const date = (iso: string | null) => (iso ? format.dateTime(new Date(iso), { dateStyle: "medium", timeZone: "Europe/Berlin" }) : "–");
  const maxChecks = Math.max(1, ...daily.map((d) => d.checks));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <SiteHeader minimal />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted">{t("lead", { email: user.email ?? "" })}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/shops" className="btn btn-ghost text-sm">{t("shops.nav")}</Link>
            <Link href="/account" className="btn btn-ghost text-sm">{t("toAccount")}</Link>
          </div>
        </div>

        {notice && (
          <p
            className={`mt-6 rounded-xl border p-4 text-sm ${notice === "gifted" || notice === "revoked" ? "border-line bg-soft" : "border-stop/40 bg-stop/10"}`}
            role="status"
          >
            {t(`notice.${notice}`)}
          </p>
        )}
        {failed && <p className="mt-6 rounded-xl border border-stop/40 bg-stop/10 p-4 text-sm">{t("error")}</p>}

        {overview && (
          <section aria-labelledby="numbers" className="mt-8">
            <h2 id="numbers" className="sr-only">{t("numbers")}</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label={t("stat.users")} value={format.number(overview.usersTotal)} hint={t("stat.usersNew", { count: overview.usersNew7d })} />
              <Stat
                label={t("stat.proPaid")}
                value={format.number(overview.proPaid)}
                hint={[
                  t("stat.mrr", { amount: format.number(overview.proPaid * PRO_PRICE_EUR, { style: "currency", currency: "EUR" }) }),
                  overview.pastDue ? t("stat.pastDue", { count: overview.pastDue }) : "",
                ].filter(Boolean).join(" · ")}
              />
              <Stat label={t("stat.proGift")} value={format.number(overview.proGift)} />
              <Stat label={t("stat.devices")} value={format.number(overview.devicesLinked)} />
              <Stat label={t("stat.checksToday")} value={format.number(overview.checksToday)} hint={t("stat.activeDevices", { count: overview.activeDevicesToday })} />
              <Stat label={t("stat.aiToday")} value={format.number(overview.aiToday)} />
              <Stat label={t("stat.linksToday")} value={format.number(overview.linksToday)} />
              <Stat label={t("stat.refusedToday")} value={format.number(overview.refusedToday)} hint={t("stat.refusedHint")} />
            </div>
          </section>
        )}

        {!failed && (
          <section className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="history">
            <h2 id="history" className="text-lg font-bold">{t("history", { days: DAYS })}</h2>
            <p className="mt-1 text-sm text-muted">{t("historyLead")}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 pr-3 font-semibold">{t("col.day")}</th>
                    <th className="py-2 pr-3 font-semibold">{t("col.checks")}</th>
                    <th className="py-2 pr-3 text-right font-semibold">{t("col.devices")}</th>
                    <th className="py-2 pr-3 text-right font-semibold">{t("col.ai")}</th>
                    <th className="py-2 pr-3 text-right font-semibold">{t("col.links")}</th>
                    <th className="py-2 text-right font-semibold">{t("col.refused")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...daily].reverse().map((d) => (
                    <tr key={d.day} className={d.day === today ? "font-semibold" : undefined}>
                      <td className="whitespace-nowrap py-1.5 pr-3">
                        {format.dateTime(new Date(`${d.day}T12:00:00Z`), { weekday: "short", day: "2-digit", month: "2-digit" })}
                      </td>
                      <td className="py-1.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="h-2 rounded-full bg-brand" style={{ width: `${Math.round((d.checks / maxChecks) * 100)}%`, minWidth: d.checks ? 4 : 0 }} aria-hidden />
                          <span className="tabular-nums">{d.checks}</span>
                        </div>
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{d.devices}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{d.ai}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{d.links}</td>
                      <td className="py-1.5 text-right tabular-nums">{d.refused}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!failed && (
          <section className="mt-10" aria-labelledby="users">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="users" className="text-lg font-bold">{t("users", { count: total })}</h2>
            </div>
            <form method="get" className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">{t("search")}</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
                <input name="q" type="search" defaultValue={query} placeholder={t("searchPlaceholder")} className="field w-full pl-9" />
              </label>
              <label>
                <span className="sr-only">{t("filterLabel")}</span>
                <select name="filter" defaultValue={filter} className="field w-full sm:w-auto">
                  {USER_FILTERS.map((f) => (
                    <option key={f} value={f}>{t(`filter.${f}`)}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-primary">{t("searchButton")}</button>
            </form>

            {users.length === 0 ? (
              <p className="mt-6 text-sm text-muted">{t("noUsers")}</p>
            ) : (
              <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
                {users.map((u) => (
                  <li key={u.id} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-semibold">{u.email}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {t("registered", { date: date(u.createdAt) })} · {t("lastLogin", { date: date(u.lastSignInAt) })} ·{" "}
                          {t("devicesToday", { devices: u.devices, checks: u.checksToday })}
                        </p>
                      </div>
                      <PlanBadge user={u} t={t} date={date} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                      {u.stripeCustomerId && (
                        <a
                          href={`https://dashboard.stripe.com/customers/${encodeURIComponent(u.stripeCustomerId)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-brand hover:underline"
                        >
                          {t("stripe")}
                        </a>
                      )}
                      {u.proSource === "gift" && (
                        <form action={revokePro}>
                          <input type="hidden" name="userId" value={u.id} />
                          <input type="hidden" name="back" value={backTo} />
                          <button type="submit" className="font-semibold text-stop hover:underline">{t("revoke")}</button>
                        </form>
                      )}
                      <details className="group w-full sm:w-auto">
                        <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-brand hover:underline">
                          <Gift className="size-4" aria-hidden /> {u.proSource === "gift" ? t("giftChange") : t("gift")}
                        </summary>
                        <form action={giftPro} className="mt-3 grid gap-2 rounded-xl border border-line bg-soft p-3 sm:grid-cols-[auto_1fr_auto] sm:items-end">
                          <input type="hidden" name="userId" value={u.id} />
                          <input type="hidden" name="back" value={backTo} />
                          <label className="text-xs font-semibold text-muted">
                            {t("giftUntil")}
                            <input name="until" type="date" min={today} className="field mt-1 w-full" />
                          </label>
                          <label className="text-xs font-semibold text-muted">
                            {t("giftNote")}
                            <input name="note" type="text" maxLength={200} placeholder={t("giftNotePlaceholder")} className="field mt-1 w-full" />
                          </label>
                          <button type="submit" className="btn btn-primary text-sm">{t("giftSubmit")}</button>
                          <p className="text-xs text-muted sm:col-span-3">{t("giftHint")}</p>
                        </form>
                      </details>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {total > PAGE_SIZE && (
              <nav className="mt-4 flex items-center justify-between text-sm" aria-label={t("pages")}>
                {page > 0 ? <Link href={`/admin${listParams({ page: String(page - 1) })}`} className="btn btn-ghost">{t("prev")}</Link> : <span />}
                <span className="text-muted">{t("pageOf", { page: page + 1, pages: Math.ceil(total / PAGE_SIZE) })}</span>
                {(page + 1) * PAGE_SIZE < total ? <Link href={`/admin${listParams({ page: String(page + 1) })}`} className="btn btn-ghost">{t("next")}</Link> : <span />}
              </nav>
            )}
          </section>
        )}

        {!failed && (
          <section className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="log">
            <h2 id="log" className="text-lg font-bold">{t("log")}</h2>
            {log.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t("logEmpty")}</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {log.map((l, i) => (
                  <li key={`${l.at}-${i}`} className="flex flex-wrap gap-x-2">
                    <span className="text-muted">{format.dateTime(new Date(l.at), { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Berlin" })}</span>
                    <span>
                      {l.action === "gift_pro"
                        ? t("logGift", { target: l.targetEmail ?? t("deleted"), until: l.until ? date(l.until) : t("noEnd") })
                        : l.action === "shop_add"
                          ? t("logShopAdd", { count: l.count, source: l.source ?? "–", domain: l.domain ?? "" })
                          : l.action === "shop_remove"
                            ? t("logShopRemove", { domain: l.domain ?? "" })
                            : l.action === "shop_unexclude"
                              ? t("logShopUnexclude", { domain: l.domain ?? "" })
                              : l.action === "feed_import"
                                ? t("logFeedImport", { source: l.source ?? "–", added: l.added, removed: l.removed, total: l.total })
                                : t("logRevoke", { target: l.targetEmail ?? t("deleted") })}
                      {l.note ? ` („${l.note}“)` : ""}
                    </span>
                    {l.action !== "feed_import" && <span className="text-muted">{t("logBy", { admin: l.adminEmail ?? t("deleted") })}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

type T = Awaited<ReturnType<typeof getTranslations<"admin">>>;

function PlanBadge({ user, t, date }: { user: AdminUser; t: T; date: (iso: string | null) => string }) {
  if (user.plan !== "pro") {
    return (
      <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-muted">
        {user.subscriptionStatus !== "none" ? t("planFreeStatus", { status: user.subscriptionStatus }) : t("planFree")}
      </span>
    );
  }
  const label =
    user.proSource === "gift"
      ? user.giftUntil
        ? t("planGiftUntil", { date: date(user.giftUntil) })
        : t("planGift")
      : user.subscriptionStatus === "past_due"
        ? t("planPastDue")
        : t("planPaid");
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
      <BadgeCheck className="size-3.5" aria-hidden /> {label}
      {user.giftNote && <span className="font-normal text-muted">· {user.giftNote}</span>}
    </span>
  );
}
