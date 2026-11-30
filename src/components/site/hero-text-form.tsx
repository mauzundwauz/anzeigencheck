"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Search, TextCursorInput } from "lucide-react";
import { useRouter } from "@/i18n/navigation";

/** Session key that hands the pasted text to the check page (stays in this tab). */
export const PENDING_TEXT_KEY = "anzeigenlupe:pending-text";

/**
 * The design's input bar, as "paste the listing text" instead of a link:
 * the text goes to /check via sessionStorage and is checked in the browser.
 */
export function HeroTextForm() {
  const t = useTranslations("hero");
  const router = useRouter();
  const [text, setText] = useState("");
  return (
    <form
      className="flex w-full max-w-[34rem] items-center gap-2 rounded-xl bg-white p-1.5 pl-4 shadow-[0_10px_30px_-10px_rgba(0,0,0,.45)]"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          if (text.trim()) sessionStorage.setItem(PENDING_TEXT_KEY, text);
        } catch {
          // storage blocked: the check page just opens empty
        }
        router.push("/check");
      }}
    >
      <TextCursorInput className="size-5 shrink-0 text-[#5b6b63]" aria-hidden />
      <label htmlFor="hero-text" className="sr-only">{t("inputLabel")}</label>
      <input
        id="hero-text"
        className="min-w-0 flex-1 bg-transparent py-2 text-[13px] text-[#0d1b14] placeholder:text-[#6b7a72] focus:outline-none"
        placeholder={t("inputPlaceholder")}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" className="btn btn-primary shrink-0 rounded-lg px-4 py-2.5 font-display text-[12.5px] sm:px-5">
        <Search className="size-4" strokeWidth={2.5} aria-hidden /> <span className="hidden sm:inline">{t("inputButton")}</span>
      </button>
    </form>
  );
}
