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

/**
 * Sites that list nearly every product by name (buy-back, refurbished,
 * price comparison, marketplaces). A text hit there only means the product
 * exists, not that someone copied the listing.
 */
const GENERIC_PRODUCT_HOSTS = [
  ...SHOP_HOSTS,
  "ebay.",
  "rebuy.",
  "tm24.de",
  "verkaufen.de",
  "myswooop.",
  "sk-phone.",
  "wirkaufens.",
  "clevertronic.",
  "zoxs.",
  "momox.",
  "backmarket.",
  "asgoodasnew.",
  "refurbed.",
  "handyverkauf.",
  "geizhals.",
  "check24.",
  "billiger.de",
  "preis.de",
  "kaufland.",
];

/**
 * Google Lens often returns redirect links (google.com/goto?url=…) whose
 * target is not readable; then the result's `source` ("Amazon.de", "Rebuy")
 * is the only hint where the photo lives.
 */
function siteLabel(h: SearchHit): string {
  return `${hostOf(h.url)} ${h.source}`.toLowerCase();
}

function onSite(h: SearchHit, sites: string[]): boolean {
  const label = siteLabel(h);
  return sites.some((site) => {
    const name = site.replace(/\..*$/, "").replace(/[^a-z0-9-]/g, "");
    return new RegExp(`(^|[^a-z0-9])${name}([^a-z0-9]|$)`).test(label);
  });
}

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

export function withoutOwnListing(
  hits: SearchHit[],
  ownUrl: string,
  ownAdId: string | null,
): SearchHit[] {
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

/** Kleinanzeigen pages that are not a single listing (search, category, profile). */
export function isKleinanzeigenNonListing(url: string): boolean {
  const host = hostOf(url);
  if (host !== "kleinanzeigen.de" && !host.endsWith(".kleinanzeigen.de"))
    return false;
  return !/\/s-anzeige\//.test(url);
}

function words(s: string): string[] {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Minimum run of consecutive phrase words a snippet must contain to count as a copy. */
export const MIN_SHARED_WORDS = 5;

/** True if `text` contains at least MIN_SHARED_WORDS consecutive words of `phrase`. */
export function sharesPhrase(text: string, phrase: string): boolean {
  const p = words(phrase);
  const t = ` ${words(text).join(" ")} `;
  const n = Math.min(MIN_SHARED_WORDS, p.length);
  for (let i = 0; i + n <= p.length; i++) {
    if (t.includes(` ${p.slice(i, i + n).join(" ")} `)) return true;
  }
  return false;
}

/**
 * Keeps only hits that really reuse the listing text: no generic product
 * pages, no Kleinanzeigen search pages, and the snippet must contain a run of
 * the searched phrase (search engines loosen quoted queries).
 */
export function verifiedTextHits(
  hits: SearchHit[],
  phrase: string | null,
): SearchHit[] {
  if (!phrase) return [];
  return hits.filter(
    (h) =>
      !onSite(h, GENERIC_PRODUCT_HOSTS) &&
      !isKleinanzeigenNonListing(h.url) &&
      sharesPhrase(`${h.title} ${h.snippet ?? ""}`, phrase),
  );
}

/** Image hits without Kleinanzeigen search/category pages (those show many ads at once). */
export function relevantImageHits(hits: SearchHit[]): SearchHit[] {
  return hits.filter((h) => !isKleinanzeigenNonListing(h.url));
}

/**
 * Dealers publish the same photos and texts on their own website and social
 * media, so for commercial sellers "found elsewhere" is expected and only
 * shown with a small weight. A photo from a big shop stays suspicious.
 */
export const COMMERCIAL_ELSEWHERE_WEIGHT = 5;

const shopName = (h: SearchHit) =>
  hostOf(h.url) === "google.com" ? h.source : hostOf(h.url);

/** Classifieds sites: a hit there is another person's listing, not a product page. */
const CLASSIFIEDS_HOSTS = [
  "kleinanzeigen.",
  "willhaben.",
  "markt.de",
  "quoka.",
  "shpock.",
  "vinted.",
  "locanto.",
  "kalaydo.",
];

/**
 * Kleinanzeigen page titles read "<title> in <Bundesland> - <Ort>"; Lens
 * often hides the URL behind a google.com redirect, then the title is the
 * only hint that the hit is a listing.
 */
const STATES = [
  "Baden-Württemberg",
  "Bayern",
  "Berlin",
  "Brandenburg",
  "Bremen",
  "Hamburg",
  "Hessen",
  "Mecklenburg-Vorpommern",
  "Niedersachsen",
  "Nordrhein-Westfalen",
  "Rheinland-Pfalz",
  "Saarland",
  "Sachsen",
  "Sachsen-Anhalt",
  "Schleswig-Holstein",
  "Thüringen",
];
const LISTING_TITLE = new RegExp(
  `\\sin\\s+(?:${STATES.join("|")})\\s+-\\s+\\S`,
);

export function isOtherListing(h: SearchHit): boolean {
  return (
    adIdFromUrl(h.url) !== null ||
    onSite(h, CLASSIFIEDS_HOSTS) ||
    LISTING_TITLE.test(h.title)
  );
}

/**
 * Private sellers take their own photos. The same photo in another person's
 * listing (often in another town) is the typical sign of a copied scam ad,
 * so it weighs enough for "high" on its own.
 */
export const OTHER_LISTING_WEIGHT = 50;

export function imageFindings(
  hits: SearchHit[],
  commercial = false,
): Finding[] {
  if (hits.length === 0) return [];
  const findings: Finding[] = [];
  const shops = hits.filter((h) => onSite(h, SHOP_HOSTS));
  if (shops.length > 0) {
    findings.push({
      code: "image_found_on_shop",
      weight: 30,
      params: { count: shops.length, host: shopName(shops[0]) },
    });
  }
  const listings = commercial
    ? []
    : hits.filter((h) => !onSite(h, SHOP_HOSTS) && isOtherListing(h));
  if (listings.length > 0) {
    findings.push({
      code: "image_in_other_listing",
      weight: OTHER_LISTING_WEIGHT,
      params: { count: listings.length },
    });
  }
  const others = hits.length - shops.length - listings.length;
  if (others > 0) {
    const weight = commercial
      ? COMMERCIAL_ELSEWHERE_WEIGHT
      : Math.min(15 + others * 5, 35);
    findings.push({
      code: "image_found_elsewhere",
      weight,
      params: { count: others },
    });
  }
  return findings;
}

export function textFindings(hits: SearchHit[], commercial = false): Finding[] {
  if (hits.length === 0) return [];
  const weight = commercial
    ? COMMERCIAL_ELSEWHERE_WEIGHT
    : Math.min(20 + hits.length * 5, 40);
  return [
    { code: "text_found_elsewhere", weight, params: { count: hits.length } },
  ];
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
    .map((s) =>
      s
        .trim()
        .replace(/^[-*–]\s*/, "")
        .replace(/[.!?]+$/, ""),
    )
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
