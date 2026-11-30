"use client";

import { useMemo, useState } from "react";
import { ChevronDown, CircleHelp, CreditCard, Search, SearchCheck, ShieldCheck } from "lucide-react";

const ICONS = { general: CircleHelp, check: SearchCheck, privacy: ShieldCheck, plans: CreditCard };

export type FaqCategory = { id: keyof typeof ICONS; label: string; items: Array<{ q: string; a: string }> };

/** Help page: search field, category sidebar and accordion, all client-side. */
export function FaqBrowser({ categories, labels }: {
  categories: FaqCategory[];
  labels: { search: string; searchButton: string; noResults: string; all: string };
}) {
  const [active, setActive] = useState<FaqCategory["id"] | null>(null);
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");

  const items = useMemo(() => {
    const q = applied.trim().toLowerCase();
    return categories
      .filter((c) => q !== "" || active === null || c.id === active)
      .flatMap((c) => c.items)
      .filter((i) => q === "" || `${i.q} ${i.a}`.toLowerCase().includes(q));
  }, [categories, active, applied]);

  return (
    <>
      <form
        className="mt-6 flex max-w-[40rem] items-center gap-2 rounded-xl border border-line bg-white p-1.5 pl-4 shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(query);
        }}
      >
        <Search className="size-5 shrink-0 text-ink/70" aria-hidden />
        <label htmlFor="faq-search" className="sr-only">{labels.search}</label>
        <input
          id="faq-search"
          type="search"
          className="min-w-0 flex-1 bg-transparent py-2 text-[14.5px] focus:outline-none"
          placeholder={labels.search}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value === "") setApplied("");
          }}
        />
        <button type="submit" className="btn btn-primary rounded-lg px-6 py-2.5 font-display">{labels.searchButton}</button>
      </form>

      <div className="mt-10 grid gap-6 md:grid-cols-[15rem_1fr]">
        <nav className="flex flex-row flex-wrap gap-1.5 md:flex-col" aria-label={labels.all}>
          <button
            type="button"
            onClick={() => setActive(null)}
            className={`rounded-lg px-3.5 py-2.5 text-left font-semibold ${active === null ? "bg-[#e3f6ea] text-[#0a6b30] shadow-[inset_3px_0_0_#0c9a3e]" : "text-ink/85 hover:bg-soft"}`}
          >
            {labels.all}
          </button>
          {categories.map(({ id, label }) => {
            const Icon = ICONS[id];
            return (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left font-semibold ${active === id ? "bg-[#e3f6ea] text-[#0a6b30] shadow-[inset_3px_0_0_#0c9a3e]" : "text-ink/85 hover:bg-soft"}`}
            >
              <Icon className="size-[18px]" aria-hidden /> {label}
            </button>
            );
          })}
        </nav>
        <div className="space-y-2">
          {items.length === 0 && <p className="rounded-lg border border-line p-4 text-ink/75">{labels.noResults}</p>}
          {items.map(({ q, a }, i) => (
            <details key={q} open={i === 0} className="group rounded-lg border border-line bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-bold">
                {q}
                <ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-1.5 pb-1 text-[14px] leading-snug text-ink/75">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </>
  );
}
