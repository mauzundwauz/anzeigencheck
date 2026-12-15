import { describe, expect, it } from "vitest";
import { evaluateHeuristics, locationCountry } from "./heuristics";
import { median, priceFindings, priceQuery } from "./price";
import { adPlace, imageFindings, isOtherListing, pickSearchPhrase, relevantImageHits, sharesPhrase, textFindings, verifiedTextHits, withoutOwnListing } from "./matches";
import { runCheck } from "./run-check";
import { scoreFindings } from "./scoring";
import type { AdSnapshot } from "./types";

const base: AdSnapshot = {
  platform: "kleinanzeigen",
  url: "https://www.kleinanzeigen.de/s-anzeige/rennrad/2912345678-217-1234",
  adId: "2912345678",
  title: "Rennrad Carbon 56",
  price: 900,
  description: "Gut gepflegtes Rennrad, wurde nur bei schönem Wetter gefahren und immer trocken gelagert. Abholung in Köln.",
  imageUrls: ["https://img.kleinanzeigen.de/api/v1/prod-ads/images/aa/aa11?rule=$_59.AUTO"],
  seller: { name: "Eva", activeSince: "2018-05-01", isCommercial: false },
  shippingOnly: false,
};
const today = new Date("2026-11-29T12:00:00Z");
const codes = (ad: AdSnapshot) => evaluateHeuristics(ad, today).map((f) => f.code).sort();

describe("heuristics", () => {
  it("a normal listing has no findings", () => {
    expect(codes(base)).toEqual([]);
  });

  it("detects the classic scam mix", () => {
    const ad: AdSnapshot = {
      ...base,
      description: "Bin zur Zeit im Ausland auf Montage. Versand nur, Zahlung per PayPal Freunde. Schreib mir auf WhatsApp 0176 1234567.",
      seller: { ...base.seller, activeSince: "2026-11-25" },
      shippingOnly: true,
    };
    expect(codes(ad)).toEqual(
      ["foreign_seller_story", "friends_payment", "new_seller_expensive", "off_platform_contact", "shipping_only_expensive"].sort(),
    );
    expect(scoreFindings(evaluateHeuristics(ad, today)).level).toBe("high");
  });

  it("detects courier stories and game or gift card payments", () => {
    expect(codes({ ...base, description: "Mein Kurier holt die Ware ab und bringt das Geld." })).toEqual(["courier_story"]);
    expect(codes({ ...base, description: "Zahlung gern per Steam-Guthaben." })).toEqual(["off_platform_payment"]);
    expect(codes({ ...base, description: "Versand mit DHL, Abholung in Köln möglich." })).toEqual([]);
  });

  it("flags external links but not kleinanzeigen links", () => {
    expect(codes({ ...base, description: "Siehe https://www.kleinanzeigen.de/s-bestandsliste.html" })).toEqual([]);
    expect(codes({ ...base, description: "Bezahlen hier: https://kleinanzeigen-sicher-zahlen.top/pay" })).toEqual(["phishing_link"]);
    expect(codes({ ...base, description: "Siehe auch https://www.willhaben.at/iad/x und https://www.markt.de/y/a/1234567/" })).toEqual([]);
    expect(codes({ ...base, description: "Zahlung: https://willhaben.at.sicher-pay.top/x" })).toEqual(["phishing_link"]);
  });

  it("new accounts are fine for cheap items and commercial sellers", () => {
    const fresh = { ...base.seller, activeSince: "2026-11-25" };
    expect(codes({ ...base, price: 30, seller: fresh })).toEqual([]);
    expect(codes({ ...base, seller: { ...fresh, isCommercial: true } })).toEqual([]);
  });
});

describe("matches", () => {
  it("drops the listing itself and duplicates", () => {
    const hits = [
      { title: "self", url: "https://www.kleinanzeigen.de/s-anzeige/x/2912345678-217-1234?ref=1", source: "" },
      { title: "copy", url: "https://www.kleinanzeigen.de/s-anzeige/y/2999999999-217-99", source: "" },
      { title: "copy", url: "https://www.kleinanzeigen.de/s-anzeige/y/2999999999-217-99", source: "" },
    ];
    expect(withoutOwnListing(hits, base.url, base.adId).map((h) => h.title)).toEqual(["copy"]);
  });

  it("shop images weigh more", () => {
    const f = imageFindings([{ title: "", url: "https://www.amazon.de/dp/123", source: "Amazon" }]);
    expect(f).toEqual([{ code: "image_found_on_shop", weight: 30, params: { count: 1, host: "amazon.de" } }]);
  });

  it("picks a distinctive phrase and skips contact lines", () => {
    expect(pickSearchPhrase(base.description)).toBe("Gut gepflegtes Rennrad, wurde nur bei schönem Wetter gefahren und immer trocken gelagert");
    expect(pickSearchPhrase("Preis 900 € VB. Versand möglich.")).toBeNull();
  });
});

describe("match verification", () => {
  const phrase = "wurde nur bei schönem Wetter gefahren und immer trocken gelagert";

  it("needs five consecutive words of the phrase", () => {
    expect(sharesPhrase("Rad wurde nur bei schönem Wetter gefahren!", phrase)).toBe(true);
    expect(sharesPhrase("nur bei Wetter gefahren und trocken", phrase)).toBe(false);
  });

  it("drops buy-back sites, Kleinanzeigen search pages and loose matches", () => {
    const snippet = `Rennrad ${phrase}`;
    const hits = [
      { title: "a", url: "https://www.rebuy.de/verkaufen/x", source: "", snippet },
      { title: "b", url: "https://www.kleinanzeigen.de/s-rennrad/k0?x=1", source: "", snippet },
      { title: "c", url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1", source: "", snippet },
      { title: "d", url: "https://forum.example/t/1", source: "" },
    ];
    expect(verifiedTextHits(hits, phrase).map((h) => h.title)).toEqual(["c"]);
    expect(verifiedTextHits(hits, null)).toEqual([]);
  });

  it("recognises shops behind Google redirect links by their source", () => {
    const hits = [{ title: "x", url: "https://www.google.com/goto?url=CAES", source: "Amazon.de" }];
    expect(imageFindings(hits).map((f) => f.code)).toEqual(["image_found_on_shop"]);
    const rebuy = [{ title: "x", url: "https://www.google.com/goto?url=CAES", source: "Rebuy", snippet: phrase }];
    expect(verifiedTextHits(rebuy, phrase)).toEqual([]);
  });

  it("commercial sellers reusing their own material weigh little", () => {
    const hits = [{ title: "x", url: "https://www.example-shop.de/rad", source: "example-shop.de" }];
    expect(imageFindings(hits, true)).toEqual([{ code: "image_found_elsewhere", weight: 5, params: { count: 1 } }]);
    expect(textFindings(hits, true)[0].weight).toBe(5);
    expect(textFindings(hits, false)[0].weight).toBe(25);
  });

  it("the same photo in another listing is enough for high risk", () => {
    const hits = [
      // Lens redirect: only the Kleinanzeigen title shows it is a listing
      { title: "DJI Osmo Pocket 3 Creator Combo in Bayern - Hammelburg", url: "https://www.google.com/goto?url=CAES", source: "" },
      { title: "DJI Osmo Pocket 3 + DJI MIC + Akkugrif", url: "https://www.example.org/a", source: "example.org" },
      { title: "DJI Osmo Pocket 3 + DJI MIC + Akkugrif", url: "https://www.example.org/b", source: "example.org" },
      { title: "DJI Osmo Pocket 3 + DJI MIC + Akkugrif", url: "https://www.example.org/c", source: "example.org" },
    ];
    // the listing itself is in Köln, the copy in Hammelburg
    const f = imageFindings(hits, false, "köln");
    expect(f).toEqual([
      { code: "image_in_other_listing", weight: 50, params: { count: 1 } },
      { code: "image_found_elsewhere", weight: 30, params: { count: 3 } },
    ]);
    expect(scoreFindings(f).level).toBe("high");
    // own town unknown: weighed with care, still high together with the other hits
    expect(imageFindings(hits)[0]).toEqual({ code: "image_in_other_listing_unclear", weight: 25, params: { count: 1 } });
  });

  it("the same seller in the same town on several platforms is cross-posting, not a warning", () => {
    const hits = [{ title: "DJI Osmo Pocket 3 in Nordrhein-Westfalen - Köln", url: "https://www.google.com/goto?url=1", source: "" }];
    expect(imageFindings(hits, false, "köln")).toEqual([{ code: "also_listed_nearby", weight: 0, params: { count: 1 } }]);
    expect(textFindings(hits, false, "köln")).toEqual([]);
  });

  it("overview pages of classifieds sites count little (Osmo Pocket in Köln, pickup and cash only)", () => {
    const overview = [
      { title: "In Kerpen: Hifi, Audio, TV, Video, Foto gebraucht kaufen & verkaufen", url: "https://www.google.com/goto?url=1", source: "" },
      { title: "Hifi, Audio, TV, Video, Foto gebraucht kaufen & verkaufen - Quoka", url: "https://www.quoka.de/a", source: "Quoka" },
      { title: "In Aidlingen: Camcoder & digitale HD-Videokamera gebraucht kaufen", url: "https://www.google.com/goto?url=2", source: "" },
      { title: "Camcoder & digitale HD-Videokamera gebraucht kaufen - Quoka", url: "https://www.quoka.de/b", source: "Quoka" },
      { title: "Elektronik in Innenstadt - gebraucht kaufen & verkaufen - Quoka", url: "https://www.quoka.de/c", source: "Quoka" },
    ];
    const text = [
      { title: "Elektronik in Sieg) - gebraucht kaufen & verkaufen", url: "https://www.google.com/goto?url=3", source: "" },
      { title: "In Holst): Camcoder & digitale HD-Videokamera gebraucht kaufen", url: "https://www.google.com/goto?url=4", source: "" },
    ];
    const ad = {
      ...base,
      title: "DJI Osmo Pocket 3 Creator Combo mit DJI Mic 2 | Köln Abholung",
      price: 289,
      description:
        "Ich verkaufe meine gebrauchte DJI Osmo Pocket 3. Alles kann bei der Abholung ausprobiert werden. Preis: 289 € VB. " +
        "Nur persönliche Abholung im Bereich Köln Innenstadt (50667). Barzahlung bei Übergabe nach Besichtigung und Funktionsprüfung.",
      seller: { name: "x", activeSince: "2026-11-19", isCommercial: false },
      shippingOnly: false,
    };
    const place = adPlace(ad);
    expect(place).toBe("köln");
    const f = [
      ...evaluateHeuristics(ad, new Date("2026-11-30T12:00:00Z")),
      ...imageFindings(overview, false, place),
      ...textFindings(text, false, place),
    ];
    expect(f.map((x) => x.code).sort()).toEqual(["image_on_overview_pages", "new_seller_expensive", "pickup_cash_only"]);
    expect(scoreFindings(f)).toEqual({ score: 5, level: "low" });
  });

  it("pickup and cash do not soften a listing that pushes payment elsewhere", () => {
    const ad = { ...base, description: "Nur Abholung, Barzahlung. Oder vorab per PayPal Freunde und Familie überweisen." };
    expect(evaluateHeuristics(ad).map((x) => x.code)).not.toContain("pickup_cash_only");
  });

  it("finds the listing's own town", () => {
    expect(adPlace({ location: "50667 Köln - Innenstadt", title: "", description: "" })).toBe("köln");
    expect(adPlace({ title: "", description: "Abholung in 72401 Haigerloch möglich" })).toBe("haigerloch");
    expect(adPlace({ title: "", description: "Nur Versand" })).toBeNull();
  });

  it("recognises listings by ad URL, classifieds host or title, not by any 'in … -'", () => {
    expect(isOtherListing({ title: "x", url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1", source: "" })).toBe(true);
    expect(isOtherListing({ title: "x", url: "https://www.willhaben.at/iad/123", source: "" })).toBe(true);
    expect(isOtherListing({ title: "x", url: "https://www.google.com/goto?url=CAES", source: "Kleinanzeigen" })).toBe(true);
    expect(isOtherListing({ title: "Rad in Nordrhein-Westfalen - Köln", url: "https://www.google.com/goto?url=1", source: "" })).toBe(true);
    expect(isOtherListing({ title: "Fahrrad in Rot - Neu", url: "https://www.example.org/x", source: "example.org" })).toBe(false);
  });

  it("dealers' photos in other listings stay a small hint", () => {
    const hits = [{ title: "x", url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1", source: "" }];
    expect(imageFindings(hits, true)).toEqual([{ code: "image_found_elsewhere", weight: 5, params: { count: 1 } }]);
  });

  it("image hits skip Kleinanzeigen search pages but keep listings", () => {
    const hits = [
      { title: "a", url: "https://www.kleinanzeigen.de/s-rennrad/k0", source: "" },
      { title: "b", url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1", source: "" },
    ];
    expect(relevantImageHits(hits).map((h) => h.title)).toEqual(["b"]);
  });
});

const ebay: AdSnapshot = {
  platform: "ebay",
  url: "https://www.ebay.de/itm/123456789012",
  adId: "123456789012",
  title: "DJI Osmo Pocket 3 Creator Combo",
  price: 450,
  description: "Wie neu, mit Rechnung. Versand versichert mit DHL.",
  imageUrls: ["https://i.ebayimg.com/images/g/AbC/s-l1600.jpg"],
  seller: { name: "kamera_fan", activeSince: "2013-05-01", isCommercial: false, ratingCount: 240 },
  shippingOnly: false,
  location: "Köln, Deutschland",
};

describe("eBay", () => {
  it("a normal eBay listing only gets the buyer protection note", () => {
    const f = evaluateHeuristics(ebay, today);
    expect(f.map((x) => x.code)).toEqual(["buyer_protection"]);
    expect(scoreFindings(f)).toMatchObject({ level: "low", score: 0 });
  });

  it("payment outside eBay on an established account looks like a hijacked account", () => {
    const ad = { ...ebay, description: "Bitte vor dem Kauf per E-Mail melden: kamera@example.org. Zahlung nur per Überweisung." };
    expect(codes(ad)).toEqual(["account_takeover_signs", "advance_payment", "off_platform_contact", "payment_outside_platform"].sort());
    expect(scoreFindings(evaluateHeuristics(ad, today)).level).toBe("high");
  });

  it("an expensive item abroad from a private account with many ratings", () => {
    const ad = { ...ebay, location: "Shenzhen, China" };
    const f = evaluateHeuristics(ad, today);
    expect(f.map((x) => x.code).sort()).toEqual(["account_takeover_signs", "buyer_protection", "item_abroad"].sort());
    expect(f.find((x) => x.code === "item_abroad")?.params).toEqual({ host: "China" });
    expect(scoreFindings(f).level).toBe("medium");
  });

  it("few ratings and an expensive item", () => {
    expect(codes({ ...ebay, seller: { ...ebay.seller, ratingCount: 0 } })).toEqual(["buyer_protection", "few_ratings_expensive"]);
  });

  it("dealers are judged milder: imprint contact, item abroad and few ratings do not count", () => {
    const ad = {
      ...ebay,
      description: "Fragen gern an service@shop.example oder 0221 1234567.",
      location: "Shenzhen, China",
      seller: { ...ebay.seller, isCommercial: true, ratingCount: 1 },
    };
    const f = evaluateHeuristics(ad, today);
    expect(f.map((x) => x.code).sort()).toEqual(["buyer_protection", "off_platform_contact"]);
    expect(f.find((x) => x.code === "off_platform_contact")?.weight).toBe(5);
  });

  it("eBay rules stay off on other platforms", () => {
    expect(codes({ ...base, description: `${base.description} Zahlung per Überweisung.`, location: "Shenzhen, China" })).toEqual([]);
  });

  it("knows the item location country", () => {
    expect(locationCountry("Köln, Deutschland")).toBe("Deutschland");
    expect(locationCountry("Köln")).toBeNull();
  });
});

describe("market price", () => {
  it("builds a shopping query from the title", () => {
    expect(priceQuery("DJI Osmo Pocket 3 Creator Combo NEU OVP mit Rechnung!")).toBe("DJI Osmo Pocket 3 Creator Combo");
    expect(priceQuery("Neu")).toBeNull();
  });

  it("only a price under 40 % of the median of at least 3 offers counts", () => {
    expect(priceFindings(150, [499, 520, 540])).toEqual([{ code: "price_far_below_market", weight: 25, params: { median: 520 } }]);
    expect(priceFindings(250, [499, 520, 540])).toEqual([]);
    expect(priceFindings(150, [499, 520])).toEqual([]);
    expect(median([1, 3, 2, 4])).toBe(2.5);
  });

  it("runs only for expensive items of private eBay sellers", async () => {
    const engines: string[] = [];
    const fakeFetch = (async (input: URL | RequestInfo) => {
      const engine = new URL(String(input)).searchParams.get("engine") ?? "";
      engines.push(engine);
      const body = engine === "google_shopping" ? { shopping_results: [{ extracted_price: 499 }, { extracted_price: 529 }, { extracted_price: 549 }, { title: "x" }] } : {};
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const cheap = { ...ebay, price: 179 };
    const r = await runCheck(cheap, { serpApiKey: "k", fetchImpl: fakeFetch, today });
    expect(engines).not.toContain("google_shopping");
    expect(r.providers.priceCheck).toBeUndefined();

    const bait = { ...ebay, price: 200 };
    const r2 = await runCheck(bait, { serpApiKey: "k", fetchImpl: fakeFetch, today });
    expect(engines).toContain("google_shopping");
    expect(r2.providers.priceCheck).toBe("ok");
    expect(r2.findings.find((f) => f.code === "price_far_below_market")?.params).toEqual({ median: 529 });

    engines.length = 0;
    await runCheck({ ...bait, seller: { ...bait.seller, isCommercial: true } }, { serpApiKey: "k", fetchImpl: fakeFetch, today });
    expect(engines).not.toContain("google_shopping");
  });

  it("eBay item URLs count as listings and the own item is dropped", () => {
    const hits = [
      { title: "Osmo", url: "https://www.ebay.de/itm/dji-osmo/123456789012?x=1", source: "eBay" },
      { title: "Osmo", url: "https://www.ebay.de/itm/987654321098", source: "eBay" },
    ];
    const rest = withoutOwnListing(hits, ebay.url, ebay.adId);
    expect(rest.map((h) => h.url)).toEqual(["https://www.ebay.de/itm/987654321098"]);
    expect(isOtherListing(rest[0])).toBe(true);
  });
});

describe("runCheck", () => {
  it("without API key it runs on heuristics only", async () => {
    const r = await runCheck(base, { serpApiKey: undefined, today });
    expect(r.providers).toEqual({ reverseImage: "skipped", textMatch: "skipped", linkCheck: "skipped" });
    expect(r.level).toBe("low");
  });

  it("combines provider hits", async () => {
    const fakeFetch = (async (input: URL | RequestInfo) => {
      const engine = new URL(String(input)).searchParams.get("engine");
      const body =
        engine === "google_lens"
          ? { exact_matches: [{ title: "Rennrad", link: "https://www.amazon.de/dp/1", source: "Amazon" }] }
          : {
                organic_results: [
                  {
                    title: "Rennrad",
                    link: "https://www.willhaben.at/iad/123",
                    displayed_link: "willhaben.at",
                    snippet: "... wurde nur bei schönem Wetter gefahren und immer trocken gelagert ...",
                  },
                  // generic buy-back page and a loose match: must not count
                  { title: "Rennrad verkaufen", link: "https://www.rebuy.de/verkaufen/rennrad", snippet: "Rennrad nur bei schönem Wetter gefahren" },
                  { title: "Rennrad", link: "https://www.example.org/x", snippet: "Rennrad gut gepflegt, Wetter egal" },
                ],
              };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const r = await runCheck(base, { serpApiKey: "k", fetchImpl: fakeFetch, today });
    expect(r.providers).toEqual({ reverseImage: "ok", textMatch: "ok", linkCheck: "skipped" });
    expect(r.findings.map((f) => f.code)).toEqual(["image_found_on_shop", "text_found_elsewhere"]);
    expect(r.level).toBe("high");
    expect(r.textMatches.map((m) => m.url)).toEqual(["https://www.willhaben.at/iad/123"]);
    expect(r.textMatches[0]).not.toHaveProperty("snippet");
  });

  it("a failing provider does not fail the check", async () => {
    const failing = (async () => new Response("nope", { status: 500 })) as typeof fetch;
    const r = await runCheck(base, { serpApiKey: "k", fetchImpl: failing, today });
    expect(r.providers).toEqual({ reverseImage: "error", textMatch: "error", linkCheck: "skipped" });
  });
  it("a link Google lists as dangerous becomes a finding", async () => {
    const fakeFetch = (async (input: URL | RequestInfo) => {
      const url = new URL(String(input));
      const body = url.hostname === "webrisk.googleapis.com" ? { threat: { threatTypes: ["SOCIAL_ENGINEERING"] } } : {};
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const ad = { ...base, description: `${base.description} Infos: https://rad-info.example/x?ref=1` };
    const r = await runCheck(ad, { serpApiKey: undefined, webRiskApiKey: "w", fetchImpl: fakeFetch, today });
    expect(r.providers.linkCheck).toBe("ok");
    expect(r.findings.find((f) => f.code === "dangerous_link")?.params).toEqual({ host: "rad-info.example" });
  });

  it("a link to a listed fake shop becomes a finding that names the source", async () => {
    const ad = { ...base, description: `${base.description} Bestellen bei https://www.shop.billig-rad.example/kaufen?id=7` };
    const fakeShops = [{ domain: "billig-rad.example", source: "Watchlist Internet", sourceUrl: null, listedOn: "2026-12-01" }];
    const r = await runCheck(ad, { serpApiKey: undefined, fakeShops, today });
    expect(r.findings.find((f) => f.code === "fake_shop_link")).toEqual({
      code: "fake_shop_link",
      weight: 50,
      params: { host: "billig-rad.example", source: "Watchlist Internet" },
    });
    expect(r.level).toBe("high");
  });

  it("a link to a shop listed as risky is a medium warning with the source", async () => {
    const ad = { ...base, description: `${base.description} Bestellen bei https://riskant-shop.cz/` };
    const fakeShops = [{ domain: "riskant-shop.cz", source: "ČOI", sourceUrl: null, listedOn: null, kind: "risky" as const }];
    const r = await runCheck(ad, { serpApiKey: undefined, fakeShops, today });
    expect(r.findings.find((f) => f.code === "risky_shop_link")).toEqual({
      code: "risky_shop_link",
      weight: 35,
      params: { host: "riskant-shop.cz", source: "ČOI" },
    });
  });
});
