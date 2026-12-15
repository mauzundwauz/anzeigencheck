import { shopDomain, type ShopKind } from "./domain";

/**
 * Open shop lists imported once a day (/api/cron/shops). Only lists whose
 * licence allows commercial use go here; each names its source exactly as the
 * licence asks.
 *
 * - ČOI (Czech Trade Inspection Authority), "rizikové e-shopy": risky shops,
 *   daily CSV. Licence: commercial use allowed, ČOI must be named as source,
 *   the meaning must not be changed (so kind "risky", not "fake").
 *   https://coi.gov.cz/pro-spotrebitele/otevrena-data/licence-otevrenych-dat/
 */
export type Feed = {
  key: string;
  source: string;
  sourceUrl: string;
  kind: ShopKind;
  url: string;
  parse: (text: string) => string[];
};

/** One domain or URL per line, optionally followed by ";" or "," and more columns. */
export function parseDomainLines(text: string): string[] {
  const out = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const first = line.split(/[;,\t]/)[0]?.trim().replace(/^["']|["']$/g, "");
    if (!first || first.startsWith("#")) continue;
    const domain = shopDomain(first);
    if (domain) out.add(domain);
  }
  return [...out];
}

export const FEEDS: Feed[] = [
  {
    key: "coi",
    source: "Česká obchodní inspekce (ČOI)",
    sourceUrl: "https://coi.gov.cz/pro-spotrebitele/otevrena-data/rizikove-weby/",
    kind: "risky",
    url: "https://www.coi.gov.cz/userdata/files/dokumenty-ke-stazeni/open-data/rizikove.csv",
    parse: parseDomainLines,
  },
];

export type FeedResult =
  | { key: string; status: "ok"; added: number; removed: number; total: number }
  | { key: string; status: "error"; reason: string };

type ImportFn = (feed: Feed, domains: string[]) => Promise<{ added: number; removed: number; total: number }>;

/** Downloads and imports every feed; one failing feed does not stop the others. */
export async function runFeeds(feeds: Feed[], importFeed: ImportFn, fetchImpl: typeof fetch = fetch): Promise<FeedResult[]> {
  return Promise.all(
    feeds.map(async (feed): Promise<FeedResult> => {
      try {
        const res = await fetchImpl(feed.url, { signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "Anzeigenlupe feed import" } });
        if (!res.ok) return { key: feed.key, status: "error", reason: `http ${res.status}` };
        const domains = feed.parse(await res.text());
        if (domains.length === 0) return { key: feed.key, status: "error", reason: "empty" };
        return { key: feed.key, status: "ok", ...(await importFeed(feed, domains)) };
      } catch (error) {
        return { key: feed.key, status: "error", reason: error instanceof Error ? error.message.slice(0, 200) : "failed" };
      }
    }),
  );
}
