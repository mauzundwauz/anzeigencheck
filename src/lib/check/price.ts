import type { Finding } from "./types";

/**
 * "Price far below market": the listing price against the median of Google
 * Shopping offers for the same title. Shopping lists new and used offers, and
 * used goods often sell at half the new price, so only a price under 40 % of
 * the median counts. Fewer than 3 offers say nothing.
 */
export const BELOW_MARKET_RATIO = 0.4;
export const MIN_OFFERS = 3;
export const BELOW_MARKET_WEIGHT = 25;

/** Shopping query from a listing title: the first words, without condition words and symbols. */
export function priceQuery(title: string): string | null {
  const words = title
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(?:neu|neuwertig|ovp|top|wie|gebraucht|zustand|sehr|gut|original|rechnung|garantie|np|vb|versand|inkl\.?|mit|und|für)$/i.test(w))
    .slice(0, 8);
  return words.length >= 2 ? words.join(" ") : null;
}

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function priceFindings(price: number | null, prices: number[]): Finding[] {
  if (price === null || price <= 0 || prices.length < MIN_OFFERS) return [];
  const m = median(prices);
  if (price >= m * BELOW_MARKET_RATIO) return [];
  return [{ code: "price_far_below_market", weight: BELOW_MARKET_WEIGHT, params: { median: Math.round(m) } }];
}
