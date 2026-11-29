import type { Finding, SearchHit } from "./types";

/**
 * Turns raw search hits (reverse image search, exact text search) into
 * findings. The listing itself must never count as a hit; other
 * Kleinanzeigen listings do count (same photo, different ad = classic copy).
 */

const SHOP_HOSTS = [
  "amazon.",
  "otto.de",
  "mediamarkt.",
  "saturn.",
  "idealo.",
  "zalando.",
  "apple.com",
  "samsung.com",
  "alibaba.",
  "aliexpress.",
  "temu.",
];

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Kleinanzeigen listing id from a URL like /s-anzeige/slug/2912345678-217-1234. */
export function adIdFromUrl(url: string): string | null {
  const m = /\/s-anzeige\/[^/]+\/(\d{6,})-/.exec(url);
  return m ? m[1] : null;
}

export function withoutOwnListing(hits: SearchHit[], ownUrl: string, ownAdId: string | null): SearchHit[] {
  const own = ownAdId ?? adIdFromUrl(ownUrl);
  const seen = new Set<string>();
  return hits.filter((h) => {
    const id = adIdFromUrl(h.url);
    if (own && id === own) return false;
    if (h.url.split("?")[0] === ownUrl.split("?")[0]) return false;
    if (seen.has(h.url)) return false;
    seen.add(h.url);
    return true;
  });
}

export function imageFindings(hits: SearchHit[]): Finding[] {
  if (hits.length === 0) return [];
  const findings: Finding[] = [];
  const shops = hits.filter((h) => SHOP_HOSTS.some((s) => hostOf(h.url).includes(s)));
  if (shops.length > 0) {
    findings.push({ code: "image_found_on_shop", weight: 30, params: { count: shops.length, host: hostOf(shops[0].url) } });
  }
  const others = hits.length - shops.length;
  if (others > 0) {
    findings.push({ code: "image_found_elsewhere", weight: Math.min(15 + others * 5, 35), params: { count: others } });
  }
  return findings;
}

export function textFindings(hits: SearchHit[]): Finding[] {
  if (hits.length === 0) return [];
  return [{ code: "text_found_elsewhere", weight: Math.min(20 + hits.length * 5, 40), params: { count: hits.length } }];
}

/**
 * Picks the most distinctive sentence of a description for an exact-phrase
 * search: long enough to be unique, short enough for a search engine.
 * Returns null if the text is too generic to be worth a paid query.
 */
export function pickSearchPhrase(description: string): string | null {
  const sentences = description
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+|\s*[\n•]\s*/)
    .map((s) => s.trim().replace(/^[-*–]\s*/, "").replace(/[.!?]+$/, ""))
    .filter(Boolean);

  const candidates = sentences
    .map((s) => s.split(" ").filter(Boolean))
    .filter((words) => words.length >= 6)
    .map((words) => words.slice(0, 14).join(" "))
    // contact / price lines are generic and also personal data — skip them
    .filter((s) => !/@|\d{5,}|€|euro|preis|vb\b|versand|abholung/i.test(s));

  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => b.length - a.length)[0];
}
