import { isPlatformImage, type Platform } from "../../src/lib/check/platforms";
import type { AdSnapshot } from "../../src/lib/check/types";

/**
 * Reads a listing page (Kleinanzeigen, willhaben, markt.de, Vinted, eBay) into an
 * AdSnapshot. Only what the page already shows in the browser is read.
 * Selectors first, Open Graph meta tags as fallback, because markup changes
 * now and then. Pure functions over a Document, testable with fixtures.
 */

const text = (doc: Document, sel: string): string =>
  (doc.querySelector(sel)?.textContent ?? "").replace(/\s+/g, " ").trim();

const meta = (doc: Document, prop: string): string =>
  doc.querySelector(`meta[property="${prop}"]`)?.getAttribute("content")?.trim() ?? "";

export function parsePrice(raw: string): number | null {
  if (/zu verschenken/i.test(raw)) return 0;
  // "1.050 € VB", "12,50 €", willhaben's "€ 1.500,-" and eBay's "EUR 289,00"
  const m =
    /(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?\s*(?:€|EUR\b)/.exec(raw) ?? /(?:€|\bEUR)\s*(\d{1,3}(?:\.\d{3})+|\d+)/.exec(raw);
  return m ? Number(m[1].replace(/\./g, "")) : null;
}

export function parseActiveSince(raw: string): string | null {
  // Kleinanzeigen "Aktiv seit 03.04.2019", markt.de "Mitglied seit: 06.10.2021"
  const d = /(?:aktiv|mitglied)\s+seit:?\s*(\d{2})\.(\d{2})\.(\d{4})/i.exec(raw);
  if (d) return `${d[3]}-${d[2]}-${d[1]}`;
  // willhaben "User:in seit 08/2015"
  const m = /seit:?\s*(\d{2})\/(\d{4})/i.exec(raw);
  if (m) return `${m[2]}-${m[1]}-01`;
  // eBay "Mitglied seit Mai 2013", "Joined May 2013"
  const w = /(?:mitglied\s+seit|joined):?\s*([a-zäé]+)\.?\s+(\d{4})/i.exec(raw);
  const month = w ? MONTHS.findIndex((names) => names.includes(w[1].toLowerCase().slice(0, 3))) : -1;
  return w && month >= 0 ? `${w[2]}-${String(month + 1).padStart(2, "0")}-01` : null;
}

/** First three letters of German and English month names. */
const MONTHS = [["jan"], ["feb"], ["mär", "mar", "mae"], ["apr"], ["mai", "may"], ["jun"], ["jul"], ["aug"], ["sep"], ["okt", "oct"], ["nov"], ["dez", "dec"]];

const description = (doc: Document, sel: string): string =>
  (doc.querySelector(sel) as HTMLElement | null)?.innerText?.trim() || text(doc, sel);

function collectImages(doc: Document, platform: Platform, candidates: Array<string | null | undefined>): string[] {
  const urls: string[] = [];
  for (const u of candidates) {
    if (!u) continue;
    try {
      const abs = new URL(u, doc.location?.href ?? "https://example.invalid").toString();
      if (!urls.includes(abs) && isPlatformImage(platform, abs)) urls.push(abs);
    } catch {
      /* ignore broken urls */
    }
  }
  return urls.slice(0, 5);
}

function imageUrls(doc: Document): string[] {
  const urls: string[] = [];
  const push = (u: string | null | undefined) => {
    if (!u) return;
    try {
      const abs = new URL(u, doc.location?.href ?? "https://www.kleinanzeigen.de").toString();
      if (!urls.includes(abs)) urls.push(abs);
    } catch {
      /* ignore broken urls */
    }
  };
  push(doc.querySelector<HTMLImageElement>("#viewad-image")?.getAttribute("src"));
  doc.querySelectorAll<HTMLImageElement>(".galleryimage-element img").forEach((img) => {
    push(img.getAttribute("data-imgsrc") ?? img.getAttribute("src"));
  });
  push(meta(doc, "og:image"));
  return urls.filter((u) => u.startsWith("https://img.kleinanzeigen.de/")).slice(0, 5);
}

/** Which platform's listing page this URL is, or null. */
export function listingPlatform(pageUrl: string): Platform | null {
  if (/^https:\/\/(www\.)?kleinanzeigen\.de\/s-anzeige\//.test(pageUrl)) return "kleinanzeigen";
  if (/^https:\/\/(www\.)?willhaben\.at\/iad\/kaufen-und-verkaufen\/d\//.test(pageUrl)) return "willhaben";
  if (/^https:\/\/(www\.)?markt\.de\/[^?#]+\/a\/[0-9a-z]+\//.test(pageUrl)) return "markt";
  if (/^https:\/\/(www\.)?vinted\.(de|at)\/items\/\d+/.test(pageUrl)) return "vinted";
  if (/^https:\/\/(www\.)?ebay\.(de|at)\/itm\/(?:[^/?#]+\/)?\d{9,14}/.test(pageUrl)) return "ebay";
  return null;
}

export function extractAd(doc: Document, pageUrl: string): AdSnapshot | null {
  const url = pageUrl.split("#")[0];
  switch (listingPlatform(url)) {
    case "kleinanzeigen":
      return extractKleinanzeigen(doc, url);
    case "willhaben":
      return extractWillhaben(doc, url);
    case "markt":
      return extractMarkt(doc, url);
    case "vinted":
      return extractVinted(doc, url);
    case "ebay":
      return extractEbay(doc, url);
    default:
      return null;
  }
}

function extractKleinanzeigen(doc: Document, url: string): AdSnapshot | null {
  const title = text(doc, "#viewad-title") || meta(doc, "og:title");
  const description = (doc.querySelector("#viewad-description-text") as HTMLElement | null)?.innerText?.trim()
    || text(doc, "#viewad-description-text")
    || meta(doc, "og:description");
  if (!title) return null;

  const adIdFromBox = /(\d{6,14})/.exec(text(doc, "#viewad-ad-id-box"))?.[1];
  const adIdFromUrl = /\/(\d{6,14})-/.exec(url)?.[1];

  const sellerBox = text(doc, "#viewad-contact") || text(doc, ".userprofile-vip-details-text");
  const details = `${text(doc, "#viewad-details")} ${text(doc, ".boxedarticle--details--shipping")} ${text(doc, "#viewad-extra-info")}`;

  return {
    platform: "kleinanzeigen",
    url: url.split("?")[0],
    adId: adIdFromBox ?? adIdFromUrl ?? null,
    title: title.slice(0, 300),
    price: parsePrice(text(doc, "#viewad-price")),
    description: description.slice(0, 10_000),
    imageUrls: imageUrls(doc),
    seller: {
      name: text(doc, ".userprofile-vip a") || text(doc, ".userprofile-vip") || null,
      activeSince: parseActiveSince(sellerBox),
      isCommercial: /gewerblich/i.test(sellerBox),
    },
    shippingOnly: /nur versand/i.test(details),
    location: text(doc, "#viewad-locality") || null,
  };
}

/** willhaben.at: Next.js page with stable data-testid attributes. */
function extractWillhaben(doc: Document, url: string): AdSnapshot | null {
  const title = text(doc, "h1") || meta(doc, "og:title").replace(/,\s*€.*$/, "");
  if (!title) return null;
  const contact = text(doc, '[data-testid^="ad-detail-contact-box"]');
  const box = doc.querySelector('[data-testid^="ad-detail-contact-box"]')?.getAttribute("data-testid") ?? "";
  const images = Array.from(doc.querySelectorAll<HTMLImageElement>('img[data-testid^="image-"]')).flatMap((img) => [
    img.getAttribute("src"),
    img.getAttribute("data-flickity-lazyload"),
  ]);
  return {
    platform: "willhaben",
    url: url.split("?")[0],
    adId: /-(\d{6,14})\/?$/.exec(url.split("?")[0])?.[1] ?? null,
    title: title.slice(0, 300),
    price: parsePrice(text(doc, '[data-testid="contact-box-price-box-price-value"]')),
    description: description(doc, '[data-testid^="ad-description"]').slice(0, 10_000) || meta(doc, "og:description"),
    imageUrls: collectImages(doc, "willhaben", [...images, meta(doc, "og:image")]),
    seller: {
      name: text(doc, '[data-testid="top-contact-box-seller-name"]') || null,
      activeSince: parseActiveSince(text(doc, '[data-testid="top-contact-box-user-since"]')),
      // private sellers get "ad-detail-contact-box-private-…", dealers another box
      isCommercial: box !== "" && !/private/.test(box),
    },
    shippingOnly: /nur versand/i.test(contact),
    location: text(doc, '[data-testid="object-location-address"]') || null,
  };
}

/** markt.de: server-rendered page with clsy-c-* classes. */
function extractMarkt(doc: Document, url: string): AdSnapshot | null {
  const title = text(doc, ".clsy-c-expose__subject") || meta(doc, "og:title");
  if (!title) return null;
  const attributes = text(doc, ".clsy-c-expose-attributes");
  const images = Array.from(doc.querySelectorAll<HTMLImageElement>(".clsy-c-expose-media img")).flatMap((img) => [
    img.getAttribute("src"),
    img.getAttribute("data-src"),
  ]);
  const ogImages = Array.from(doc.querySelectorAll('meta[property="og:image"]')).map((m) => m.getAttribute("content"));
  return {
    platform: "markt",
    url: url.split("?")[0],
    adId: /\/a\/([0-9a-z]{6,14})\//.exec(url)?.[1] ?? null,
    title: title.slice(0, 300),
    price: parsePrice(text(doc, ".clsy-c-expose-details__price-amount")),
    description: description(doc, ".clsy-c-expose-body").slice(0, 10_000) || meta(doc, "og:description"),
    imageUrls: collectImages(doc, "markt", [...images, ...ogImages]),
    seller: {
      name: text(doc, ".clsy-c-userbox__profile-name").replace(/\s*Mitglied seit.*$/i, "") || null,
      activeSince: parseActiveSince(text(doc, ".clsy-c-userbox__profile-properties")),
      isCommercial: /gewerb/i.test(attributes),
    },
    shippingOnly: /nur versand/i.test(attributes),
  };
}

/**
 * vinted.de/.at: payment and shipping always run through Vinted, so
 * "shipping only" is normal there and not flagged. The page shows no
 * member-since date.
 */
function extractVinted(doc: Document, url: string): AdSnapshot | null {
  const summary = doc.querySelector('[data-testid="item-page-summary-plugin"]');
  const title = (summary?.querySelector("h1")?.textContent ?? "").trim() || meta(doc, "og:title").replace(/\s*\|\s*Vinted$/, "");
  if (!title) return null;
  const images = Array.from(doc.querySelectorAll<HTMLImageElement>('img[data-testid^="item-photo-"]')).map((img) =>
    img.getAttribute("src"),
  );
  const desc =
    description(doc, '[itemprop="description"]') ||
    description(doc, '[data-testid$="description-content"]') ||
    description(doc, '[data-testid*="description"]') ||
    meta(doc, "og:description");
  return {
    platform: "vinted",
    url: url.split("?")[0],
    adId: /\/items\/(\d{6,14})/.exec(url)?.[1] ?? null,
    title: title.slice(0, 300),
    price: parsePrice(text(doc, '[data-testid="item-price"]')),
    description: desc.slice(0, 10_000),
    imageUrls: collectImages(doc, "vinted", [...images, meta(doc, "og:image")]),
    seller: {
      name: text(doc, '[data-testid="profile-username"]') || null,
      activeSince: null,
      // Vinted marks dealers with a "Pro" badge whose markup is not stable; treated as private
      isCommercial: false,
    },
    shippingOnly: false,
  };
}

/** Seller areas of the eBay item page (layouts from 2024 and 2025). */
const EBAY_SELLER = [
  '[data-testid="x-sellercard-atf"]',
  ".x-sellercard-atf",
  '[data-testid="x-store-information"]',
  ".x-store-information",
  '[data-testid="x-about-this-seller"]',
  ".x-about-this-seller",
].join(", ");

/** "(1.234)" next to the seller name, or "1.234 Bewertungen" / "1,234 feedback". */
export function parseRatingCount(raw: string): number | null {
  const m = /\((\d{1,3}(?:[.,]\d{3})+|\d+)\)/.exec(raw) ?? /(\d{1,3}(?:[.,]\d{3})+|\d+)\s+(?:Bewertungen|feedback)/i.exec(raw);
  return m ? Number(m[1].replace(/[.,]/g, "")) : null;
}

/** "Standort: Köln, Deutschland" / "Located in: Cologne, Germany" in the shipping section. */
function ebayLocation(doc: Document): string | null {
  for (const span of Array.from(doc.querySelectorAll(".ux-textspans, .ux-labels-values__values"))) {
    const m = /^(?:Artikelstandort|Standort|Located in):\s*(.{2,120})$/i.exec((span.textContent ?? "").replace(/\s+/g, " ").trim());
    if (m) return m[1];
  }
  return null;
}

/**
 * ebay.de/.at item pages. The seller's description sits in an iframe on
 * another host (ebaydesc.com); the content script fills it in afterwards
 * (see ebay-desc.ts). Payment and shipping run through eBay, so "shipping
 * only" is normal there and not flagged.
 */
function extractEbay(doc: Document, url: string): AdSnapshot | null {
  const title = text(doc, "h1.x-item-title__mainTitle") || text(doc, ".x-item-title h1") || meta(doc, "og:title").replace(/\s*\|\s*eBay.*$/i, "");
  if (!title) return null;
  const images = Array.from(doc.querySelectorAll<HTMLImageElement>(".ux-image-carousel-item img, .ux-image-carousel img")).flatMap((img) => [
    img.getAttribute("data-zoom-src"),
    img.getAttribute("src"),
    img.getAttribute("data-src"),
  ]);
  const sellerBoxes = Array.from(doc.querySelectorAll(EBAY_SELLER)).map((e) => (e.textContent ?? "").replace(/\s+/g, " "));
  const seller = sellerBoxes.join(" ");
  const page = (doc.body?.textContent ?? "").replace(/\s+/g, " ");
  const privateSeller = /privatverkäufer|privater verkäufer|private seller/i.test(page);
  const commercial = !privateSeller && /gewerblicher verkäufer|rechtliche informationen des verkäufers|business seller/i.test(page);
  const name =
    text(doc, ".x-sellercard-atf__info__about-seller a") ||
    text(doc, '[data-testid="x-sellercard-atf"] a') ||
    text(doc, ".x-store-information__store-name") ||
    "";
  const subtitle = text(doc, ".x-item-subtitle");
  const specifics = text(doc, '[data-testid="ux-layout-section-evo"]') || text(doc, ".ux-layout-section-evo");
  return {
    platform: "ebay",
    url: url.split("?")[0],
    adId: /\/itm\/(?:[^/?#]+\/)?(\d{9,14})/.exec(url)?.[1] ?? null,
    title: title.slice(0, 300),
    price: parsePrice(text(doc, ".x-price-primary") || text(doc, '[data-testid="x-price-primary"]')),
    // replaced by the iframe description when the content script can read it
    description: [subtitle, specifics].filter(Boolean).join("\n").slice(0, 10_000),
    imageUrls: collectImages(doc, "ebay", [...images, meta(doc, "og:image")]),
    seller: {
      name: name.replace(/\s*\(\d[\d.,]*\).*$/, "").trim() || null,
      activeSince: parseActiveSince(seller),
      isCommercial: commercial,
      ratingCount: parseRatingCount(seller),
    },
    shippingOnly: false,
    location: ebayLocation(doc),
  };
}
