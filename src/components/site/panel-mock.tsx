import { getTranslations } from "next-intl/server";
import { ImageIcon } from "lucide-react";

/**
 * A listing with the extension's result panel, drawn in HTML (no screenshot
 * of the real site, no third-party branding). Mirrors the panel the
 * extension shows (extension/src/content.ts).
 */
export async function PanelMock() {
  const t = await getTranslations("mock");
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--stop)_18%,transparent),transparent)]" aria-hidden />
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_60px_-30px_rgba(15,42,30,.45)]">
        <div className="flex items-center gap-1.5 border-b border-line bg-soft px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <span className="ml-3 truncate rounded-md bg-surface px-2.5 py-1 text-[11px] text-muted">kleinanzeigen.de/s-anzeige/…</span>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[140px_1fr]">
          <div className="grid aspect-square place-items-center rounded-xl bg-soft text-muted">
            <ImageIcon className="size-8" aria-hidden />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("label")}</p>
            <p className="mt-1 text-lg font-bold leading-snug">{t("title")}</p>
            <p className="mt-1 text-xl font-extrabold">{t("price")}</p>
            <p className="mt-1 text-xs text-muted">{t("meta")}</p>
          </div>
        </div>
        <div className="px-5 pb-5">
          <span className="inline-flex rounded-lg bg-[#0f7b4a] px-3.5 py-2 text-sm font-semibold text-white">{t("button")}</span>
          <div className="mt-3 rounded-xl border border-line bg-surface p-4">
            <p className="flex items-center gap-2 font-bold">
              <span className="size-3 rounded-full bg-stop" aria-hidden /> {t("level")}
            </p>
            <ul className="mt-2 space-y-1.5 pl-5 text-sm [list-style:disc]">
              <li>{t("f1")}</li>
              <li>{t("f2")}</li>
              <li>{t("f3")}</li>
            </ul>
            <p className="mt-3 text-xs text-muted">{t("remaining")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
