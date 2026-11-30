import type { ProviderStatus, SearchHit } from "./types";

/**
 * Search providers. Both use SerpApi (https://serpapi.com): Google Lens
 * (exact matches) for the reverse image search and Google web search for the exact text match.
 * Without `SERPAPI_API_KEY` both return "skipped", so the check still runs
 * on heuristics alone (local development, free tier exhausted).
 */

export type ProviderResult = { status: ProviderStatus; hits: SearchHit[] };

const SERPAPI = "https://serpapi.com/search.json";
const TIMEOUT_MS = 12_000;
const MAX_HITS = 10;

type Fetch = typeof fetch;

type SerpItem = { title?: unknown; link?: unknown; source?: unknown; displayed_link?: unknown; snippet?: unknown; thumbnail?: unknown };

function toHits(items: unknown): SearchHit[] {
  if (!Array.isArray(items)) return [];
  return (items as SerpItem[])
    .filter((i) => typeof i.link === "string")
    .slice(0, MAX_HITS)
    .map((i) => ({
      title: typeof i.title === "string" ? i.title : "",
      url: i.link as string,
      source:
        typeof i.source === "string"
          ? i.source
          : typeof i.displayed_link === "string"
            ? i.displayed_link
            : "",
      ...(typeof i.snippet === "string" ? { snippet: i.snippet } : {}),
      ...(typeof i.thumbnail === "string" ? { thumbnail: i.thumbnail } : {}),
    }));
}

async function serp(params: Record<string, string>, apiKey: string, fetchImpl: Fetch): Promise<Record<string, unknown>> {
  const url = new URL(SERPAPI);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("api_key", apiKey);
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`serpapi ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

export async function reverseImageSearch(
  imageUrl: string | undefined,
  apiKey: string | undefined,
  fetchImpl: Fetch = fetch,
): Promise<ProviderResult> {
  if (!apiKey || !imageUrl) return { status: "skipped", hits: [] };
  try {
    // exact_matches = the same photo elsewhere. visual_matches would only be
    // similar-looking items (any other iPhone), which says nothing about a copy.
    const data = await serp(
      { engine: "google_lens", type: "exact_matches", url: imageUrl, hl: "de", country: "de" },
      apiKey,
      fetchImpl,
    );
    return { status: "ok", hits: toHits(data.exact_matches) };
  } catch {
    return { status: "error", hits: [] };
  }
}

export async function exactTextSearch(
  phrase: string | null,
  apiKey: string | undefined,
  fetchImpl: Fetch = fetch,
): Promise<ProviderResult> {
  if (!apiKey || !phrase) return { status: "skipped", hits: [] };
  try {
    const q = `"${phrase.replace(/"/g, "")}"`;
    const data = await serp({ engine: "google", q, hl: "de", gl: "de", num: "10" }, apiKey, fetchImpl);
    return { status: "ok", hits: toHits(data.organic_results) };
  } catch {
    return { status: "error", hits: [] };
  }
}

export type PriceResult = { status: ProviderStatus; prices: number[] };

/**
 * Prices of the same product in Google Shopping (new and used offers), for
 * the "price far below market" check. Only titles go out, never photos.
 */
export async function marketPrices(query: string | null, apiKey: string | undefined, fetchImpl: Fetch = fetch): Promise<PriceResult> {
  if (!apiKey || !query) return { status: "skipped", prices: [] };
  try {
    const data = await serp({ engine: "google_shopping", q: query, hl: "de", gl: "de" }, apiKey, fetchImpl);
    const items = Array.isArray(data.shopping_results) ? (data.shopping_results as Array<{ extracted_price?: unknown }>) : [];
    const prices = items
      .map((i) => i.extracted_price)
      .filter((p): p is number => typeof p === "number" && p > 0)
      .slice(0, 20);
    return { status: "ok", prices };
  } catch {
    return { status: "error", prices: [] };
  }
}
