import { describe, expect, it } from "vitest";
import { domainCandidates, fakeShopLinks, hashDomain, matchShop, parseDomainList, shopDomain } from "./domain";
import { buildPayload } from "./list";

describe("shopDomain", () => {
  it("strips scheme, www, path, port and case", () => {
    expect(shopDomain("https://www.Billig-Shop.de/produkt?x=1#a")).toBe("billig-shop.de");
    expect(shopDomain("billig-shop.de")).toBe("billig-shop.de");
    expect(shopDomain("http://shop.billig.de:8080/")).toBe("shop.billig.de");
    expect(shopDomain("www2.billig.de")).toBe("billig.de");
  });

  it("turns umlaut domains into punycode", () => {
    expect(shopDomain("möbel.de")).toBe("xn--mbel-5qa.de");
  });

  it("rejects what is not a public domain", () => {
    for (const bad of ["", "localhost", "192.168.0.1", "ftp://x.de", "javascript:alert(1)", "zwei worte.de", "a..de"]) {
      expect(shopDomain(bad)).toBeNull();
    }
  });
});

describe("domainCandidates", () => {
  it("walks up to two labels", () => {
    expect(domainCandidates("a.b.shop.de")).toEqual(["a.b.shop.de", "b.shop.de", "shop.de"]);
    expect(domainCandidates("shop.de")).toEqual(["shop.de"]);
  });
});

describe("parseDomainList", () => {
  it("splits pasted lists and dedupes", () => {
    expect(parseDomainList("https://a-shop.de/x\nb-shop.at, www.a-shop.de ; kaputt")).toEqual({
      domains: ["a-shop.de", "b-shop.at"],
      invalid: ["kaputt"],
    });
  });
});

describe("hashed list", () => {
  const shops = [
    { domain: "fake-shop.de", source: "Watchlist Internet", sourceUrl: "https://www.watchlist-internet.at/", listedOn: "2026-12-01" },
    { domain: "noch-ein-fake.at", source: "Watchlist Internet", sourceUrl: "https://www.watchlist-internet.at/", listedOn: null },
    { domain: "betrug.shop", source: "Verbraucherzentrale", sourceUrl: null, listedOn: null },
  ];

  it("contains no domain in clear text and lists each source once", async () => {
    const payload = await buildPayload(shops, new Date("2026-12-15T00:00:00Z"));
    expect(JSON.stringify(payload)).not.toContain("fake-shop");
    expect(payload.sources).toHaveLength(2);
    expect(payload.entries[0]).toEqual([await hashDomain("fake-shop.de"), 0, "2026-12-01"]);
    expect(payload.entries[2][1]).toBe(1);
  });

  it("matches subdomains of a listed shop, not the other way round", async () => {
    const payload = await buildPayload(shops);
    expect(await matchShop("checkout.fake-shop.de", payload)).toEqual({
      domain: "fake-shop.de",
      source: { name: "Watchlist Internet", url: "https://www.watchlist-internet.at/", kind: "fake" },
      listedOn: "2026-12-01",
    });
    expect(await matchShop("de", payload)).toBeNull();
    expect(await matchShop("echter-shop.de", payload)).toBeNull();
    const sub = await buildPayload([{ domain: "shop.example.de", source: "X", sourceUrl: null, listedOn: null }]);
    expect(await matchShop("example.de", sub)).toBeNull();
  });

  it("prefers a fake entry over a risky one for the same domain", async () => {
    const both = [
      { domain: "beide.cz", source: "Watchlist Internet", sourceUrl: null, listedOn: null, kind: "fake" as const },
      { domain: "beide.cz", source: "ČOI", sourceUrl: null, listedOn: null, kind: "risky" as const },
    ];
    const payload = await buildPayload(both);
    expect(payload.entries).toHaveLength(2);
    expect((await matchShop("beide.cz", payload))?.source.kind).toBe("fake");
    expect(fakeShopLinks(["https://beide.cz/"], [...both].reverse())[0].kind).toBe("fake");
  });

  it("finds listing links to listed shops", () => {
    expect(fakeShopLinks(["https://www.fake-shop.de/a", "https://ok.de/", "https://pay.betrug.shop/x"], shops).map((s) => s.domain)).toEqual([
      "fake-shop.de",
      "betrug.shop",
    ]);
    expect(fakeShopLinks(["https://fake-shop.de/"], [])).toEqual([]);
  });
});
