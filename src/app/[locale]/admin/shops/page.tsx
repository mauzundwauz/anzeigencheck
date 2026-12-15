import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site/header";
import { isAdmin } from "@/lib/account/account";
import { loadExclusions, loadFeedImports, loadShops, type LogEntry, type ShopRow } from "@/lib/admin/admin";
import { createClient } from "@/lib/supabase/server";
import { addShops, removeShop, unexcludeShop } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fake-Shops · Admin · Anzeigenlupe", robots: { index: false, follow: false } };

const NOTICES = ["shop_added", "shop_removed", "shop_unexcluded", "shop_invalid", "error"] as const;
type Search = { q?: string; notice?: string; count?: string; skipped?: string };

export default async function AdminShopsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Search> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("admin.shops");
  const format = await getFormatter();

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) {
    redirect({ href: `/login?next=/${locale}/admin/shops`, locale });
    return null;
  }
  if (!(await isAdmin(supabase))) notFound();

  const query = (sp.q ?? "").trim().slice(0, 100);
  const notice = NOTICES.find((n) => n === sp.notice) ?? null;
  const skipped = (sp.skipped ?? "").trim().slice(0, 1000);
  let shops: ShopRow[] = [];
  let total = 0;
  let exclusions: { domain: string; excludedAt: string }[] = [];
  let imports: LogEntry[] = [];
  let failed = false;
  try {
    [{ shops, total }, exclusions, imports] = await Promise.all([loadShops(supabase, query), loadExclusions(supabase), loadFeedImports(supabase)]);
  } catch {
    failed = true;
  }
  const date = (iso: string | null) => (iso ? format.dateTime(new Date(iso), { dateStyle: "medium", timeZone: "Europe/Berlin" }) : "–");
  const ok = notice === "shop_added" || notice === "shop_removed" || notice === "shop_unexcluded";

  return (
    <>
      <SiteHeader minimal />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">{t("lead")}</p>
          </div>
          <Link href="/admin" className="btn btn-ghost text-sm">{t("back")}</Link>
        </div>

        {notice && (
          <p className={`mt-6 rounded-xl border p-4 text-sm ${ok ? "border-line bg-soft" : "border-stop/40 bg-stop/10"}`} role="status">
            {t(`notice.${notice}`, { count: Number(sp.count ?? 0) || 0 })}
            {notice === "shop_added" && skipped ? ` ${t("skipped", { list: skipped })}` : ""}
          </p>
        )}
        {failed && <p className="mt-6 rounded-xl border border-stop/40 bg-stop/10 p-4 text-sm">{t("error")}</p>}

        <section className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="add">
          <h2 id="add" className="text-lg font-bold">{t("add")}</h2>
          <p className="mt-1 text-sm text-muted">{t("addHint")}</p>
          <form action={addShops} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-semibold">
              {t("domains")}
              <textarea name="domains" required rows={5} className="field font-mono text-sm font-normal" placeholder={"billig-shop.de\nhttps://www.noch-ein-fake.at/angebot"} />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="grid gap-1 text-sm font-semibold">
                {t("source")}
                <input name="source" required maxLength={100} className="field font-normal" placeholder="Watchlist Internet" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                {t("sourceUrl")}
                <input name="sourceUrl" type="url" maxLength={490} pattern="https://.*" className="field font-normal" placeholder="https://…" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                {t("listedOn")}
                <input name="listedOn" type="date" className="field font-normal" />
              </label>
            </div>
            <div>
              <button type="submit" className="btn btn-primary">{t("submit")}</button>
            </div>
          </form>
        </section>

        {!failed && (
          <section className="mt-10" aria-labelledby="list">
            <h2 id="list" className="text-lg font-bold">{t("list", { count: total })}</h2>
            <form method="get" className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input name="q" defaultValue={query} className="field flex-1" placeholder={t("searchPlaceholder")} aria-label={t("searchPlaceholder")} />
              <button type="submit" className="btn btn-ghost">{t("search")}</button>
            </form>
            {shops.length === 0 ? (
              <p className="mt-4 text-sm text-muted">{t("empty")}</p>
            ) : (
              <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
                {shops.map((s) => (
                  <li key={s.domain} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <p className="font-mono font-semibold">{s.domain}</p>
                      <p className="text-muted">
                        {s.sourceUrl ? (
                          <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{s.source}</a>
                        ) : (
                          s.source
                        )}
                        {" · "}
                        {t(s.kind === "risky" ? "kindRisky" : "kindFake")}
                        {s.feed ? ` · ${t("feed")}` : ""}
                        {" · "}
                        {t("rowDates", { listed: date(s.listedOn), added: date(s.addedAt) })}
                      </p>
                    </div>
                    <form action={removeShop}>
                      <input type="hidden" name="domain" value={s.domain} />
                      <span className="sr-only">{t("removeHint")}</span>
                      <button type="submit" className="btn btn-ghost text-sm">{t("remove")}</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {!failed && (
          <section className="mt-10 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="feeds">
            <h2 id="feeds" className="text-lg font-bold">{t("feeds")}</h2>
            <p className="mt-1 text-sm text-muted">{t("feedsLead")}</p>
            {imports.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t("feedsNone")}</p>
            ) : (
              <ul className="mt-3 space-y-1 text-sm">
                {imports.map((l, i) => (
                  <li key={`${l.at}-${i}`}>
                    <span className="text-muted">{format.dateTime(new Date(l.at), { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Berlin" })}</span>{" "}
                    {t("feedRun", { source: l.source ?? "–", added: l.added, removed: l.removed, total: l.total })}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {!failed && (
          <section className="mt-10" aria-labelledby="exclusions">
            <h2 id="exclusions" className="text-lg font-bold">{t("exclusions", { count: exclusions.length })}</h2>
            <p className="mt-1 text-sm text-muted">{t("exclusionsLead")}</p>
            {exclusions.length > 0 && (
              <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface">
                {exclusions.map((e) => (
                  <li key={e.domain} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm">
                    <span className="font-mono">{e.domain}</span>
                    <form action={unexcludeShop}>
                      <input type="hidden" name="domain" value={e.domain} />
                      <button type="submit" className="btn btn-ghost text-sm">{t("unexclude")}</button>
                    </form>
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
