// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { adSnapshotSchema } from "../../src/lib/check/schema";
import { extractAd, listingPlatform, parseActiveSince, parsePrice, parseRatingCount } from "../src/extract";

/** Markup reduced from real pages (30.11.2026), names and texts replaced. */
const doc = (html: string) => new DOMParser().parseFromString(html, "text/html");

const WILLHABEN = `<html><head>
<meta property="og:title" content="DJI Phantom 3 Professional, € 150,- (8010 Graz) - willhaben">
<meta property="og:image" content="https://cache.willhaben.at/mmo/7/188/272/1047_1.jpg"></head><body>
<h1>DJI Phantom 3 Professional</h1>
<img src="https://cache.willhaben.at/mmo/7/188/272/1047_1.jpg" data-testid="image-0">
<img data-flickity-lazyload="https://cache.willhaben.at/mmo/7/188/272/1047_2.jpg" data-testid="image-1">
<div data-testid="ad-detail-contact-box-private-top">
  <span data-testid="contact-box-price-box-price-value">€ 1.150</span>
  <span data-testid="top-contact-box-seller-name">Max</span>
  <span data-testid="top-contact-box-user-since">User:in seit 08/2015</span>
</div>
<div data-testid="ad-description-Beschreibung">Ich verkaufe meine Drohne. Bezahlung nur per Vorkasse.</div>
</body></html>`;

const MARKT = `<html><head>
<meta property="og:image" content="https://imagecache.markt.de/abc=/fit-in/750x562/images_classifieds/98/08/b749.jpg">
<meta property="og:image" content="https://imagecache.markt.de/def=/fit-in/750x562/images_classifieds/2e/cb/f127.jpg"></head><body>
<h1 class="clsy-c-expose__subject" id="clsy-c-expose-header">Nikon D60 DSLR Kamera Kit</h1>
<div class="clsy-c-expose-details"><span class="clsy-c-expose-details__price-amount">85 €</span></div>
<div class="clsy-c-expose-body">Biete diese Nikon mit Zubehör an.</div>
<div class="clsy-c-userbox__profile-properties"><span class="clsy-c-userbox__profile-name">Mich.M.68</span> Mitglied seit: 06.10.2021</div>
<div class="clsy-c-expose-attributes">Info zur Anzeige Ort 88045 Friedrichshafen Anzeigentyp Privatangebot</div>
</body></html>`;

const VINTED = `<html><head>
<meta property="og:title" content="D40 Handbuch | Vinted">
<meta property="og:description" content="D40 Handbuch - das Nikon Handbuch zur Digitalfotografie">
<meta property="og:image" content="https://images1.vinted.net/t/02_01/f800/a9040c2f.webp?s=3e69"></head><body>
<div data-testid="item-page-summary-plugin"><h1>D40 Handbuch</h1></div>
<div data-testid="item-price"><p>1,00 €</p></div>
<img src="https://images1.vinted.net/t/02_01/f800/a9040c2f.webp?s=3e69" data-testid="item-photo-1--img">
<span data-testid="profile-username">bordeauxsquirrel</span>
</body></html>`;

const EBAY = `<html><head>
<meta property="og:title" content="DJI Osmo Pocket 3 Creator Combo | eBay">
<meta property="og:image" content="https://i.ebayimg.com/images/g/AbC/s-l1600.jpg"></head><body>
<div class="x-item-title"><h1 class="x-item-title__mainTitle"><span class="ux-textspans">DJI Osmo Pocket 3 Creator Combo</span></h1></div>
<div class="x-item-subtitle">Wie neu, mit Rechnung</div>
<div class="x-price-primary"><span class="ux-textspans">EUR 289,00</span></div>
<div class="ux-image-carousel">
  <div class="ux-image-carousel-item"><img src="https://i.ebayimg.com/images/g/AbC/s-l500.jpg" data-zoom-src="https://i.ebayimg.com/images/g/AbC/s-l1600.jpg"></div>
  <div class="ux-image-carousel-item"><img data-src="https://i.ebayimg.com/images/g/DeF/s-l1600.jpg"></div>
  <div class="ux-image-carousel-item"><img src="https://tracking.example/pixel.gif"></div>
</div>
<div data-testid="x-sellercard-atf" class="x-sellercard-atf">
  <div class="x-sellercard-atf__info__about-seller"><a href="/str/x"><span class="ux-textspans">kamera_fan</span></a></div>
  <span class="ux-textspans">(1.234)</span> <span class="ux-textspans">99,5% positive Bewertungen</span>
</div>
<div class="x-about-this-seller"><span class="ux-textspans">Mitglied seit Mai 2013</span></div>
<div class="ux-labels-values"><span class="ux-textspans">Standort: Köln, Deutschland</span></div>
<p>Privatverkäufer: Für diesen Kauf gelten keine Verbraucherrechte.</p>
<iframe id="desc_ifr" src="https://itm.ebaydesc.com/itmdesc/123456789012"></iframe>
</body></html>`;

describe("listingPlatform", () => {
  it("knows listing pages and nothing else", () => {
    expect(listingPlatform("https://www.willhaben.at/iad/kaufen-und-verkaufen/d/dji-phantom-3-1882721047/")).toBe("willhaben");
    expect(listingPlatform("https://www.markt.de/nikon-d60/a/2157449c/?geoUrlId=x")).toBe("markt");
    expect(listingPlatform("https://www.vinted.de/items/11035366948-d40-handbuch")).toBe("vinted");
    expect(listingPlatform("https://www.vinted.at/items/11035366948")).toBe("vinted");
    expect(listingPlatform("https://www.willhaben.at/iad/kaufen-und-verkaufen/marktplatz?keyword=x")).toBeNull();
    expect(listingPlatform("https://www.vinted.de/catalog?search_text=x")).toBeNull();
    expect(listingPlatform("https://www.ebay.de/itm/123456789012?hash=x")).toBe("ebay");
    expect(listingPlatform("https://www.ebay.at/itm/dji-osmo/123456789012")).toBe("ebay");
    expect(listingPlatform("https://www.ebay.de/sch/i.html?_nkw=osmo")).toBeNull();
  });
});

describe("extractAd on other platforms", () => {
  it("willhaben", () => {
    const ad = extractAd(doc(WILLHABEN), "https://www.willhaben.at/iad/kaufen-und-verkaufen/d/dji-phantom-3-1882721047/?ref=x");
    expect(ad).toMatchObject({
      platform: "willhaben",
      url: "https://www.willhaben.at/iad/kaufen-und-verkaufen/d/dji-phantom-3-1882721047/",
      adId: "1882721047",
      title: "DJI Phantom 3 Professional",
      price: 1150,
      seller: { name: "Max", activeSince: "2015-08-01", isCommercial: false },
    });
    expect(ad!.description).toContain("Vorkasse");
    expect(ad!.imageUrls).toHaveLength(2);
    expect(adSnapshotSchema.safeParse(ad).success).toBe(true);
  });

  it("markt.de", () => {
    const ad = extractAd(doc(MARKT), "https://www.markt.de/nikon-d60/a/2157449c/?geoUrlId=friedrichshafen");
    expect(ad).toMatchObject({
      platform: "markt",
      url: "https://www.markt.de/nikon-d60/a/2157449c/",
      adId: "2157449c",
      title: "Nikon D60 DSLR Kamera Kit",
      price: 85,
      seller: { name: "Mich.M.68", activeSince: "2021-10-06", isCommercial: false },
    });
    expect(ad!.imageUrls).toHaveLength(2);
    expect(adSnapshotSchema.safeParse(ad).success).toBe(true);
  });

  it("Vinted", () => {
    const ad = extractAd(doc(VINTED), "https://www.vinted.de/items/11035366948-d40-handbuch");
    expect(ad).toMatchObject({
      platform: "vinted",
      adId: "11035366948",
      title: "D40 Handbuch",
      price: 1,
      shippingOnly: false,
      seller: { name: "bordeauxsquirrel", activeSince: null, isCommercial: false },
    });
    expect(ad!.description).toContain("Digitalfotografie");
    expect(ad!.imageUrls).toEqual(["https://images1.vinted.net/t/02_01/f800/a9040c2f.webp?s=3e69"]);
    expect(adSnapshotSchema.safeParse(ad).success).toBe(true);
  });
});

describe("extractAd on eBay", () => {
  it("reads title, price, photos, seller, ratings and location", () => {
    const ad = extractAd(doc(EBAY), "https://www.ebay.de/itm/123456789012?hash=item1c&var=0");
    expect(ad).toMatchObject({
      platform: "ebay",
      url: "https://www.ebay.de/itm/123456789012",
      adId: "123456789012",
      title: "DJI Osmo Pocket 3 Creator Combo",
      price: 289,
      shippingOnly: false,
      location: "Köln, Deutschland",
      seller: { name: "kamera_fan", activeSince: "2013-05-01", isCommercial: false, ratingCount: 1234 },
    });
    expect(ad!.description).toContain("Wie neu");
    expect(ad!.imageUrls).toEqual(["https://i.ebayimg.com/images/g/AbC/s-l1600.jpg", "https://i.ebayimg.com/images/g/AbC/s-l500.jpg", "https://i.ebayimg.com/images/g/DeF/s-l1600.jpg"]);
    expect(adSnapshotSchema.safeParse(ad).success).toBe(true);
  });

  it("recognises business sellers", () => {
    const html = EBAY.replace("<p>Privatverkäufer: Für diesen Kauf gelten keine Verbraucherrechte.</p>", "<h2>Rechtliche Informationen des Verkäufers</h2>");
    expect(extractAd(doc(html), "https://www.ebay.de/itm/123456789012")!.seller.isCommercial).toBe(true);
  });
});

describe("API input stays tied to the platform", () => {
  it("rejects images or URLs from another platform", () => {
    const ad = extractAd(doc(VINTED), "https://www.vinted.de/items/11035366948-d40-handbuch")!;
    expect(adSnapshotSchema.safeParse({ ...ad, imageUrls: ["https://cache.willhaben.at/x.jpg"] }).success).toBe(false);
    expect(adSnapshotSchema.safeParse({ ...ad, imageUrls: ["https://evil.example/x.jpg"] }).success).toBe(false);
    expect(adSnapshotSchema.safeParse({ ...ad, url: "https://www.willhaben.at/iad/x" }).success).toBe(false);
  });

  it("treats a snapshot without platform (extension < 0.5.0) as Kleinanzeigen", () => {
    const ad = extractAd(doc(VINTED), "https://www.vinted.de/items/11035366948-d40-handbuch")!;
    const { platform: _p, ...old } = ad;
    void _p;
    expect(adSnapshotSchema.safeParse(old).success).toBe(false);
    const ka = { ...old, url: "https://www.kleinanzeigen.de/s-anzeige/x/1234567890-1-1", imageUrls: [] };
    const parsed = adSnapshotSchema.safeParse(ka);
    expect(parsed.success && parsed.data.platform).toBe("kleinanzeigen");
  });
});

describe("parsers for other platforms", () => {
  it("prices and member dates", () => {
    expect(parsePrice("€ 1.500,-")).toBe(1500);
    expect(parsePrice("€ 150")).toBe(150);
    expect(parseActiveSince("User:in seit 08/2015")).toBe("2015-08-01");
    expect(parseActiveSince("Mitglied seit: 06.10.2021")).toBe("2021-10-06");
    expect(parsePrice("EUR 289,00")).toBe(289);
    expect(parsePrice("1.299,00 EUR")).toBe(1299);
    expect(parseActiveSince("Mitglied seit März 2024")).toBe("2024-03-01");
    expect(parseActiveSince("Joined Oct 2019")).toBe("2019-10-01");
    expect(parseRatingCount("kamera_fan (0)")).toBe(0);
    expect(parseRatingCount("12.345 Bewertungen")).toBe(12345);
    expect(parseRatingCount("99,5% positive Bewertungen")).toBeNull();
  });
});
