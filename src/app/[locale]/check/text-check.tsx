"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ClipboardPaste, Puzzle, Search, ShieldAlert, ShieldCheck, ShieldQuestion, TextCursorInput } from "lucide-react";
import { evaluateChat, MAX_CHAT_CHARS, type ChatResult } from "@/lib/check/chat";
import { RiskGauge } from "@/components/site/illustrations";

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

  const tabs: Array<{ id: Tab; label: string; icon: typeof Puzzle }> = [
    { id: "text", label: t("tabText"), icon: TextCursorInput },
    { id: "extension", label: t("tabExtension"), icon: Puzzle },
  ];

  const verdict = result
    ? {
        high: { icon: ShieldAlert, box: "bg-[#fde7e7] text-stop", title: t("high") },
        medium: { icon: ShieldQuestion, box: "bg-[#fff3d6] text-[#9a6a00]", title: t("medium") },
        low: { icon: ShieldCheck, box: "bg-soft text-brand", title: t("low") },
      }[result.level]
    : null;

  return (
    <div className="card p-4 sm:p-6">
      <div role="tablist" className="flex gap-2 border-b border-line">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px flex items-center gap-2 border-b-[3px] px-3 py-3 text-sm font-bold sm:px-5 sm:text-base ${tab === id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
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
          <label htmlFor="ad-text" className="sr-only">{t("label")}</label>
          <textarea
            id="ad-text"
            className="field min-h-40 resize-y"
            placeholder={t("placeholder")}
            maxLength={MAX_CHAT_CHARS}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setResult(null);
            }}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <ClipboardPaste className="size-4" aria-hidden /> {t("local")}
            </p>
            <button type="submit" className="btn btn-primary px-6" disabled={text.trim().length < 20} aria-disabled={text.trim().length < 20}>
              <Search className="size-4" aria-hidden /> {t("submit")}
            </button>
          </div>

          {result && verdict && (
            <div className="mt-6 grid gap-5 border-t border-line pt-6 md:grid-cols-[1fr_auto]" role="status">
              <div>
                <div className={`flex items-center gap-3 rounded-xl p-3.5 ${verdict.box}`}>
                  <verdict.icon className="size-8 shrink-0" aria-hidden />
                  <p className="text-lg font-extrabold">{verdict.title}</p>
                </div>
                {result.findings.length > 0 ? (
                  <ul className="mt-3 divide-y divide-line">
                    {result.findings.map((x) => (
                      <li key={x.code} className="py-2.5 text-sm leading-relaxed">{f(x.code)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm leading-relaxed text-muted">{t("none")}</p>
                )}
                <p className="mt-3 rounded-xl bg-soft p-3 text-xs leading-relaxed text-muted">{t("limits")}</p>
              </div>
              <div className="md:border-l md:border-line md:pl-5">
                <RiskGauge score={result.score} label={verdict.title} caption={t("hint")} />
              </div>
            </div>
          )}
        </form>
      ) : (
        <div className="mt-5 grid items-center gap-5 sm:grid-cols-[1fr_auto]">
          <div>
            <p className="font-bold">{t("extTitle")}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t("extBody")}</p>
          </div>
          {installButton}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
        <span className="text-muted">{t("platforms")}</span>
        <span className="rounded-lg border border-line bg-surface px-2.5 py-1 font-semibold">Kleinanzeigen</span>
        <span className="rounded-lg border border-dashed border-line px-2.5 py-1 text-muted">{t("planned", { name: "Vinted" })}</span>
        <span className="rounded-lg border border-dashed border-line px-2.5 py-1 text-muted">{t("planned", { name: "willhaben" })}</span>
      </div>
    </div>
  );
}
