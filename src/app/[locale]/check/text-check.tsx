"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ListChecks, Lock, Puzzle, Search, ShieldAlert, ShieldCheck, ShieldQuestion, TextCursorInput } from "lucide-react";
import { evaluateChat, MAX_CHAT_CHARS, type ChatResult } from "@/lib/check/chat";
import { RiskGauge } from "@/components/site/illustrations";
import { PENDING_TEXT_KEY } from "@/components/site/hero-text-form";

type Tab = "text" | "extension";

/**
 * Text check on the website. Runs the same pattern rules as the extension's
 * chat check, entirely in the browser: the text is never sent anywhere.
 * There is deliberately no "paste a link" field: fetching listings from our
 * server would break the platform's terms.
 */
export function TextCheck({ installButton }: { installButton: ReactNode }) {
  const t = useTranslations("textCheck");
  const f = useTranslations("findings");
  const [tab, setTab] = useState<Tab>("text");
  const [text, setText] = useState("");
  const [result, setResult] = useState<ChatResult | null>(null);

  // Text handed over from the start page's input bar.
  useEffect(() => {
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem(PENDING_TEXT_KEY);
      sessionStorage.removeItem(PENDING_TEXT_KEY);
    } catch {
      pending = null;
    }
    if (pending) {
      setText(pending);
      setResult(evaluateChat(pending));
    }
  }, []);

  const tabs: Array<{ id: Tab; label: string; icon: typeof Puzzle }> = [
    { id: "text", label: t("tabText"), icon: TextCursorInput },
    { id: "extension", label: t("tabExtension"), icon: Puzzle },
  ];
  const tooShort = text.trim().length < 20;

  const verdict = result
    ? {
        high: { icon: ShieldAlert, box: "bg-[#fde8e8] text-[#d61f1f]", title: t("high") },
        medium: { icon: ShieldQuestion, box: "bg-[#fff3d6] text-[#9a6a00]", title: t("medium") },
        low: { icon: ShieldCheck, box: "bg-soft text-brand", title: t("low") },
      }[result.level]
    : null;

  return (
    <div className="card rounded-2xl px-5 pb-5 pt-2 sm:px-6">
      <div role="tablist" className="flex gap-2 border-b border-line">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px flex items-center gap-2.5 border-b-[3px] px-3 py-3.5 font-display text-[14px] font-bold sm:px-7 sm:text-[15.5px] ${tab === id ? "border-brand text-brand" : "border-transparent font-semibold text-ink/80 hover:text-ink"}`}
          >
            <Icon className="size-5" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {tab === "text" ? (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            setResult(evaluateChat(text));
          }}
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
            <label htmlFor="ad-text" className="sr-only">{t("label")}</label>
            <div className="relative flex-1">
              <ListChecks className="pointer-events-none absolute left-4 top-4 size-5 text-[#7a8981]" aria-hidden />
              <textarea
                id="ad-text"
                rows={2}
                className="field min-h-[3.5rem] resize-y rounded-xl py-3.5 pl-12 text-[14.5px]"
                placeholder={t("placeholder")}
                maxLength={MAX_CHAT_CHARS}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setResult(null);
                }}
              />
            </div>
            <button type="submit" className="btn btn-primary rounded-xl px-8 font-display text-[16.5px] md:self-start md:py-4" disabled={tooShort} aria-disabled={tooShort}>
              <Search className="size-5" strokeWidth={2.5} aria-hidden /> {t("submit")}
            </button>
          </div>

          {result && verdict && (
            <div className="mt-5 grid gap-5 rounded-xl border border-line p-4 md:grid-cols-[1fr_auto]" role="status">
              <div>
                <div className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 ${verdict.box}`}>
                  <verdict.icon className="size-8 shrink-0" aria-hidden />
                  <p className="font-display text-[17px] font-bold">{verdict.title}</p>
                </div>
                {result.findings.length > 0 ? (
                  <ul className="mt-2 divide-y divide-line">
                    {result.findings.map((x) => (
                      <li key={x.code} className="flex gap-2.5 py-2 text-[13px] leading-snug">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#fde8e8] text-[10px] font-bold text-[#e02424]">!</span>
                        {f(x.code)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[13px] leading-snug text-ink/75">{t("none")}</p>
                )}
                <p className="mt-3 rounded-lg bg-soft p-3 text-[11.5px] leading-snug text-ink/75">{t("limits")}</p>
              </div>
              <div className="md:w-48 md:border-l md:border-line md:pl-5">
                <p className="mb-2 text-center font-display text-[14px] font-bold">{t("meter")}</p>
                <RiskGauge score={result.score} label={verdict.title} />
              </div>
            </div>
          )}
        </form>
      ) : (
        <div className="mt-5 grid items-center gap-5 sm:grid-cols-[1fr_auto]">
          <div>
            <p className="font-display text-[15.5px] font-bold">{t("extTitle")}</p>
            <p className="mt-1 text-[14px] leading-snug text-ink/75">{t("extBody")}</p>
          </div>
          {installButton}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[14px]">
        <span className="mr-1 text-ink/80">{t("platforms")}</span>
        <span className="rounded-lg border border-line bg-white px-3 py-1.5 font-bold shadow-sm">Kleinanzeigen</span>
        <span className="rounded-lg border border-line bg-white px-3 py-1.5 text-ink/75 shadow-sm">{t("planned", { name: "Vinted" })}</span>
        <span className="rounded-lg border border-line bg-white px-3 py-1.5 text-ink/75 shadow-sm">{t("planned", { name: "willhaben" })}</span>
        <span className="ml-auto flex items-center gap-1.5 text-ink/80"><Lock className="size-4" aria-hidden /> {t("local")}</span>
      </div>
    </div>
  );
}
