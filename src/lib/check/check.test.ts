import { describe, expect, it } from "vitest";
import { evaluateHeuristics } from "./heuristics";
import {
  imageFindings,
  isOtherListing,
  pickSearchPhrase,
  relevantImageHits,
  sharesPhrase,
  textFindings,
  verifiedTextHits,
  withoutOwnListing,
} from "./matches";
import { runCheck } from "./run-check";
import { scoreFindings } from "./scoring";
import type { AdSnapshot } from "./types";

const base: AdSnapshot = {
  platform: "kleinanzeigen",
  url: "https://www.kleinanzeigen.de/s-anzeige/rennrad/2912345678-217-1234",
  adId: "2912345678",
  title: "Rennrad Carbon 56",
  price: 900,
  description:
    "Gut gepflegtes Rennrad, wurde nur bei schönem Wetter gefahren und immer trocken gelagert. Abholung in Köln.",
  imageUrls: [
    "https://img.kleinanzeigen.de/api/v1/prod-ads/images/aa/aa11?rule=$_59.AUTO",
  ],
  seller: { name: "Eva", activeSince: "2018-05-01", isCommercial: false },
  shippingOnly: false,
};
const today = new Date("2026-11-29T12:00:00Z");
const codes = (ad: AdSnapshot) =>
  evaluateHeuristics(ad, today)
    .map((f) => f.code)
    .sort();

describe("heuristics", () => {
  it("a normal listing has no findings", () => {
    expect(codes(base)).toEqual([]);
  });

  it("detects the classic scam mix", () => {
    const ad: AdSnapshot = {
      ...base,
      description:
        "Bin zur Zeit im Ausland auf Montage. Versand nur, Zahlung per PayPal Freunde. Schreib mir auf WhatsApp 0176 1234567.",
      seller: { ...base.seller, activeSince: "2026-11-25" },
      shippingOnly: true,
    };
    expect(codes(ad)).toEqual(
      [
        "foreign_seller_story",
        "friends_payment",
        "new_seller_expensive",
        "off_platform_contact",
        "shipping_only_expensive",
      ].sort(),
    );
    expect(scoreFindings(evaluateHeuristics(ad, today)).level).toBe("high");
  });

  it("detects courier stories and game or gift card payments", () => {
    expect(
      codes({
        ...base,
        description: "Mein Kurier holt die Ware ab und bringt das Geld.",
      }),
    ).toEqual(["courier_story"]);
    expect(
      codes({ ...base, description: "Zahlung gern per Steam-Guthaben." }),
    ).toEqual(["off_platform_payment"]);
    expect(
      codes({
        ...base,
        description: "Versand mit DHL, Abholung in Köln möglich.",
      }),
    ).toEqual([]);
  });

  it("flags external links but not kleinanzeigen links", () => {
    expect(
      codes({
        ...base,
        description: "Siehe https://www.kleinanzeigen.de/s-bestandsliste.html",
      }),
    ).toEqual([]);
    expect(
      codes({
        ...base,
        description:
          "Bezahlen hier: https://kleinanzeigen-sicher-zahlen.top/pay",
      }),
    ).toEqual(["phishing_link"]);
  });

  it("new accounts are fine for cheap items and commercial sellers", () => {
    const fresh = { ...base.seller, activeSince: "2026-11-25" };
    expect(codes({ ...base, price: 30, seller: fresh })).toEqual([]);
    expect(
      codes({ ...base, seller: { ...fresh, isCommercial: true } }),
    ).toEqual([]);
  });
});

describe("matches", () => {
  it("drops the listing itself and duplicates", () => {
    const hits = [
      {
        title: "self",
        url: "https://www.kleinanzeigen.de/s-anzeige/x/2912345678-217-1234?ref=1",
        source: "",
      },
      {
        title: "copy",
        url: "https://www.kleinanzeigen.de/s-anzeige/y/2999999999-217-99",
        source: "",
      },
      {
        title: "copy",
        url: "https://www.kleinanzeigen.de/s-anzeige/y/2999999999-217-99",
        source: "",
      },
    ];
    expect(
      withoutOwnListing(hits, base.url, base.adId).map((h) => h.title),
    ).toEqual(["copy"]);
  });

  it("shop images weigh more", () => {
    const f = imageFindings([
      { title: "", url: "https://www.amazon.de/dp/123", source: "Amazon" },
    ]);
    expect(f).toEqual([
      {
        code: "image_found_on_shop",
        weight: 30,
        params: { count: 1, host: "amazon.de" },
      },
    ]);
  });

  it("picks a distinctive phrase and skips contact lines", () => {
    expect(pickSearchPhrase(base.description)).toBe(
      "Gut gepflegtes Rennrad, wurde nur bei schönem Wetter gefahren und immer trocken gelagert",
    );
    expect(pickSearchPhrase("Preis 900 € VB. Versand möglich.")).toBeNull();
  });
});

describe("match verification", () => {
  const phrase =
    "wurde nur bei schönem Wetter gefahren und immer trocken gelagert";

  it("needs five consecutive words of the phrase", () => {
    expect(
      sharesPhrase("Rad wurde nur bei schönem Wetter gefahren!", phrase),
    ).toBe(true);
    expect(sharesPhrase("nur bei Wetter gefahren und trocken", phrase)).toBe(
      false,
    );
  });

  it("drops buy-back sites, Kleinanzeigen search pages and loose matches", () => {
    const snippet = `Rennrad ${phrase}`;
    const hits = [
      {
        title: "a",
        url: "https://www.rebuy.de/verkaufen/x",
        source: "",
        snippet,
      },
      {
        title: "b",
        url: "https://www.kleinanzeigen.de/s-rennrad/k0?x=1",
        source: "",
        snippet,
      },
      {
        title: "c",
        url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1",
        source: "",
        snippet,
      },
      { title: "d", url: "https://forum.example/t/1", source: "" },
    ];
    expect(verifiedTextHits(hits, phrase).map((h) => h.title)).toEqual(["c"]);
    expect(verifiedTextHits(hits, null)).toEqual([]);
  });

  it("recognises shops behind Google redirect links by their source", () => {
    const hits = [
      {
        title: "x",
        url: "https://www.google.com/goto?url=CAES",
        source: "Amazon.de",
      },
    ];
    expect(imageFindings(hits).map((f) => f.code)).toEqual([
      "image_found_on_shop",
    ]);
    const rebuy = [
      {
        title: "x",
        url: "https://www.google.com/goto?url=CAES",
        source: "Rebuy",
        snippet: phrase,
      },
    ];
    expect(verifiedTextHits(rebuy, phrase)).toEqual([]);
  });

  it("commercial sellers reusing their own material weigh little", () => {
    const hits = [
      {
        title: "x",
        url: "https://www.example-shop.de/rad",
        source: "example-shop.de",
      },
    ];
    expect(imageFindings(hits, true)).toEqual([
      { code: "image_found_elsewhere", weight: 5, params: { count: 1 } },
    ]);
    expect(textFindings(hits, true)[0].weight).toBe(5);
    expect(textFindings(hits, false)[0].weight).toBe(25);
  });

  it("the same photo in another listing is enough for high risk", () => {
    const hits = [
      // Lens redirect: only the Kleinanzeigen title shows it is a listing
      {
        title: "DJI Osmo Pocket 3 Creator Combo in Bayern - Hammelburg",
        url: "https://www.google.com/goto?url=CAES",
        source: "",
      },
      {
        title: "DJI Osmo Pocket 3 + DJI MIC + Akkugrif",
        url: "https://www.example.org/a",
        source: "example.org",
      },
      {
        title: "DJI Osmo Pocket 3 + DJI MIC + Akkugrif",
        url: "https://www.example.org/b",
        source: "example.org",
      },
      {
        title: "DJI Osmo Pocket 3 + DJI MIC + Akkugrif",
        url: "https://www.example.org/c",
        source: "example.org",
      },
    ];
    const f = imageFindings(hits);
    expect(f).toEqual([
      { code: "image_in_other_listing", weight: 50, params: { count: 1 } },
      { code: "image_found_elsewhere", weight: 30, params: { count: 3 } },
    ]);
    expect(scoreFindings(f).level).toBe("high");
  });

  it("recognises listings by ad URL, classifieds host or title, not by any 'in … -'", () => {
    expect(
      isOtherListing({
        title: "x",
        url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1",
        source: "",
      }),
    ).toBe(true);
    expect(
      isOtherListing({
        title: "x",
        url: "https://www.willhaben.at/iad/123",
        source: "",
      }),
    ).toBe(true);
    expect(
      isOtherListing({
        title: "x",
        url: "https://www.google.com/goto?url=CAES",
        source: "Kleinanzeigen",
      }),
    ).toBe(true);
    expect(
      isOtherListing({
        title: "Rad in Nordrhein-Westfalen - Köln",
        url: "https://www.google.com/goto?url=1",
        source: "",
      }),
    ).toBe(true);
    expect(
      isOtherListing({
        title: "Fahrrad in Rot - Neu",
        url: "https://www.example.org/x",
        source: "example.org",
      }),
    ).toBe(false);
  });

  it("dealers' photos in other listings stay a small hint", () => {
    const hits = [
      {
        title: "x",
        url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1",
        source: "",
      },
    ];
    expect(imageFindings(hits, true)).toEqual([
      { code: "image_found_elsewhere", weight: 5, params: { count: 1 } },
    ]);
  });

  it("image hits skip Kleinanzeigen search pages but keep listings", () => {
    const hits = [
      {
        title: "a",
        url: "https://www.kleinanzeigen.de/s-rennrad/k0",
        source: "",
      },
      {
        title: "b",
        url: "https://www.kleinanzeigen.de/s-anzeige/rad/2999999999-217-1",
        source: "",
      },
    ];
    expect(relevantImageHits(hits).map((h) => h.title)).toEqual(["b"]);
  });
});

describe("runCheck", () => {
  it("without API key it runs on heuristics only", async () => {
    const r = await runCheck(base, { serpApiKey: undefined, today });
    expect(r.providers).toEqual({
      reverseImage: "skipped",
      textMatch: "skipped",
      linkCheck: "skipped",
    });
    expect(r.level).toBe("low");
  });

  it("combines provider hits", async () => {
    const fakeFetch = (async (input: URL | RequestInfo) => {
      const engine = new URL(String(input)).searchParams.get("engine");
      const body =
        engine === "google_lens"
          ? {
              exact_matches: [
                {
                  title: "Rennrad",
                  link: "https://www.amazon.de/dp/1",
                  source: "Amazon",
                },
              ],
            }
          : {
              organic_results: [
                {
                  title: "Rennrad",
                  link: "https://www.willhaben.at/iad/123",
                  displayed_link: "willhaben.at",
                  snippet:
                    "... wurde nur bei schönem Wetter gefahren und immer trocken gelagert ...",
                },
                // generic buy-back page and a loose match: must not count
                {
                  title: "Rennrad verkaufen",
                  link: "https://www.rebuy.de/verkaufen/rennrad",
                  snippet: "Rennrad nur bei schönem Wetter gefahren",
                },
                {
                  title: "Rennrad",
                  link: "https://www.example.org/x",
                  snippet: "Rennrad gut gepflegt, Wetter egal",
                },
              ],
            };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const r = await runCheck(base, {
      serpApiKey: "k",
      fetchImpl: fakeFetch,
      today,
    });
    expect(r.providers).toEqual({
      reverseImage: "ok",
      textMatch: "ok",
      linkCheck: "skipped",
    });
    expect(r.findings.map((f) => f.code)).toEqual([
      "image_found_on_shop",
      "text_found_elsewhere",
    ]);
    expect(r.level).toBe("high");
    expect(r.textMatches.map((m) => m.url)).toEqual([
      "https://www.willhaben.at/iad/123",
    ]);
    expect(r.textMatches[0]).not.toHaveProperty("snippet");
  });

  it("a failing provider does not fail the check", async () => {
    const failing = (async () =>
      new Response("nope", { status: 500 })) as typeof fetch;
    const r = await runCheck(base, {
      serpApiKey: "k",
      fetchImpl: failing,
      today,
    });
    expect(r.providers).toEqual({
      reverseImage: "error",
      textMatch: "error",
      linkCheck: "skipped",
    });
  });
  it("a link Google lists as dangerous becomes a finding", async () => {
    const fakeFetch = (async (input: URL | RequestInfo) => {
      const url = new URL(String(input));
      const body =
        url.hostname === "webrisk.googleapis.com"
          ? { threat: { threatTypes: ["SOCIAL_ENGINEERING"] } }
          : {};
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const ad = {
      ...base,
      description: `${base.description} Infos: https://rad-info.example/x?ref=1`,
    };
    const r = await runCheck(ad, {
      serpApiKey: undefined,
      webRiskApiKey: "w",
      fetchImpl: fakeFetch,
      today,
    });
    expect(r.providers.linkCheck).toBe("ok");
    expect(r.findings.find((f) => f.code === "dangerous_link")?.params).toEqual(
      { host: "rad-info.example" },
    );
  });
});
