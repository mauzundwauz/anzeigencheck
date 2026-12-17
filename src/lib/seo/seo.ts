import type { Metadata, MetadataRoute } from "next";
import { routing, type Locale } from "@/i18n/routing";

/** Production origin; every canonical and sitemap entry points here, also on anzeigencheck.vercel.app. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://anzeigenlupe.de").replace(/\/+$/, "");

/** Public pages that Google may index (path without locale, "" = home). Signed-in and noindex pages stay out. */
export const INDEXED_PATHS = ["", "/check", "/how-it-works", "/about", "/help", "/contact", "/privacy", "/terms", "/withdrawal"] as const;
export type IndexedPath = (typeof INDEXED_PATHS)[number];

/** Absolute URL of a page in one locale, e.g. https://anzeigenlupe.de/de/check. */
export function pageUrl(locale: Locale, path: string): string {
  return `${SITE_URL}/${locale}${path}`;
}

/**
 * hreflang map for one page. x-default points at the German page itself, never at "/",
 * because "/" only redirects to a locale and Google reports it as "page with redirect".
 */
export function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) languages[locale] = pageUrl(locale, path);
  languages["x-default"] = pageUrl(routing.defaultLocale, path);
  return languages;
}

/** Self-referencing canonical plus hreflang for an indexable page. */
export function pageAlternates(locale: string, path: IndexedPath): Metadata["alternates"] {
  const current = (routing.locales as readonly string[]).includes(locale) ? (locale as Locale) : routing.defaultLocale;
  return { canonical: pageUrl(current, path), languages: languageAlternates(path) };
}

/** One sitemap entry per page and locale, each with its language alternates. */
export function sitemapEntries(): MetadataRoute.Sitemap {
  return INDEXED_PATHS.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: pageUrl(locale, path),
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.6,
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
