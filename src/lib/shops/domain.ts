/**
 * Fake-shop list: domain normalisation and hashing, shared by the API, the
 * admin page and the extension.
 *
 * The extension downloads only SHA-256 hashes of the listed domains and
 * matches the shop it is on locally, so the visited address never leaves the
 * browser. A domain is compared together with its parent domains, so
 * "shop.fake.de" matches a listed "fake.de" (but "fake.de" never matches a
 * listed "shop.fake.de").
 */

const DOMAIN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;

/**
 * "https://www.Fake-Shop.de/produkt?x=1" → "fake-shop.de". Accepts a bare host
 * too. Umlaut domains become punycode (as in the browser's address bar).
 * Returns null for anything that is not a public-looking domain.
 */
export function shopDomain(raw: string): string | null {
  const input = raw.trim();
  if (!input || /\s/.test(input)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/\.$/, "").replace(/^www\d?\./, "");
    if (host.length > 253 || !DOMAIN.test(host) || /^[\d.]+$/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
}

/** The domain and its parents with at least two labels: a.b.shop.de → a.b.shop.de, b.shop.de, shop.de. */
export function domainCandidates(domain: string): string[] {
  const labels = domain.split(".");
  const out: string[] = [];
  for (let i = 0; i <= labels.length - 2; i++) out.push(labels.slice(i).join("."));
  return out;
}

/** Lower-case hex SHA-256 of the domain (WebCrypto: works in Node, the browser and the extension). */
export async function hashDomain(domain: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(domain));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Many domains from pasted text (one per line, or separated by commas/spaces); invalid ones are returned apart. */
export function parseDomainList(text: string): { domains: string[]; invalid: string[] } {
  const domains = new Set<string>();
  const invalid: string[] = [];
  for (const part of text.split(/[\s,;]+/)) {
    if (!part) continue;
    const d = shopDomain(part);
    if (d) domains.add(d);
    else invalid.push(part);
  }
  return { domains: [...domains], invalid };
}

/**
 * "fake": the source lists the shop as fraudulent; "risky": as risky (e.g. the
 * Czech ČOI list). The warning is worded by kind, so the source's meaning is kept.
 */
export type ShopKind = "fake" | "risky";

/** What /api/shops serves: sources once, then [hash, source index, listed on] per domain and source. */
export type ShopSource = { name: string; url: string | null; kind?: ShopKind };
export type ShopListPayload = {
  version: 1;
  generatedAt: string;
  sources: ShopSource[];
  entries: [hash: string, source: number, listedOn: string | null][];
};

/** One list entry as the API reads it from the database. */
export type FakeShop = { domain: string; source: string; sourceUrl: string | null; listedOn: string | null; kind?: ShopKind };

export type ShopMatch = { domain: string; source: ShopSource; listedOn: string | null };

/** Looks a visited domain up in a downloaded list. */
export async function matchShop(domain: string, list: ShopListPayload): Promise<ShopMatch | null> {
  // a domain can be listed by several sources; "fake" entries come first in the list and win
  const byHash = new Map<string, ShopListPayload["entries"][number]>();
  for (const e of list.entries) if (!byHash.has(e[0])) byHash.set(e[0], e);
  for (const candidate of domainCandidates(domain)) {
    const entry = byHash.get(await hashDomain(candidate));
    if (entry) {
      const source = list.sources[entry[1]];
      if (source) return { domain: candidate, source, listedOn: entry[2] };
    }
  }
  return null;
}

export const FAKE_SHOP_LINK_WEIGHT = 50;
/** Listed as risky (not as fraudulent): on its own a "medium" warning. */
export const RISKY_SHOP_LINK_WEIGHT = 35;

/**
 * Links (already normalised by the link check) that lead to a listed shop.
 * Plain comparison on the server, where the list is in clear text anyway.
 */
export function fakeShopLinks(links: string[], shops: FakeShop[]): FakeShop[] {
  if (shops.length === 0) return [];
  const byDomain = new Map<string, FakeShop>();
  for (const s of shops) {
    const known = byDomain.get(s.domain);
    if (!known || (known.kind === "risky" && s.kind !== "risky")) byDomain.set(s.domain, s);
  }
  const found = new Map<string, FakeShop>();
  for (const link of links) {
    const domain = shopDomain(link);
    if (!domain) continue;
    for (const candidate of domainCandidates(domain)) {
      const shop = byDomain.get(candidate);
      if (shop) {
        found.set(shop.domain, shop);
        break;
      }
    }
  }
  return [...found.values()];
}
