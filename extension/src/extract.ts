import type { AdSnapshot } from "../../src/lib/check/types";

/**
 * Reads a Kleinanzeigen listing page into an AdSnapshot. Selectors first,
 * Open Graph meta tags as fallback, because the page markup changes now and
 * then. Pure function over a Document, so it is testable with a fixture.
 */

const text = (doc: Document, sel: string): string =>
  (doc.querySelector(sel)?.textContent ?? "").replace(/\s+/g, " ").trim();

const meta = (doc: Document, prop: string): string =>
  doc.querySelector(`meta[property="${prop}"]`)?.getAttribute("content")?.trim() ?? "";

export function parsePrice(raw: string): number | null {
  if (/zu verschenken/i.test(raw)) return 0;
  const m = /(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?\s*€/.exec(raw);
  return m ? Number(m[1].replace(/\./g, "")) : null;
}

export function parseActiveSince(raw: string): string | null {
  const m = /aktiv seit\s*(\d{2})\.(\d{2})\.(\d{4})/i.exec(raw);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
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

export function extractAd(doc: Document, pageUrl: string): AdSnapshot | null {
  const url = pageUrl.split("#")[0];
  if (!/^https:\/\/(www\.)?kleinanzeigen\.de\/s-anzeige\//.test(url)) return null;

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
  };
}
