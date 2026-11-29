// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { extractAd, parseActiveSince, parsePrice } from "../src/extract";
import { adSnapshotSchema } from "../../src/lib/check/schema";

const URL_ = "https://www.kleinanzeigen.de/s-anzeige/iphone-15-pro/2912345678-173-1234?utm=x#top";

function fixture(): Document {
  const html = readFileSync(resolve("extension/test/fixture.html"), "utf8");
  return new DOMParser().parseFromString(html, "text/html");
}

describe("extractAd", () => {
  it("reads a listing", () => {
    const ad = extractAd(fixture(), URL_);
    expect(ad).not.toBeNull();
    expect(ad!.url).toBe("https://www.kleinanzeigen.de/s-anzeige/iphone-15-pro/2912345678-173-1234");
    expect(ad!.adId).toBe("2912345678");
    expect(ad!.title).toBe("iPhone 15 Pro 256GB Titan");
    expect(ad!.price).toBe(1050);
    expect(ad!.description).toContain("PayPal Freunde");
    expect(ad!.imageUrls[0]).toContain("/aa/aa11?");
    expect(ad!.imageUrls.every((u) => u.startsWith("https://img.kleinanzeigen.de/"))).toBe(true);
    expect(ad!.seller).toEqual({ name: "Max", activeSince: "2026-11-20", isCommercial: false });
    expect(ad!.shippingOnly).toBe(true);
  });

  it("produces what the API accepts", () => {
    expect(adSnapshotSchema.safeParse(extractAd(fixture(), URL_)).success).toBe(true);
  });

  it("ignores pages that are not listings", () => {
    expect(extractAd(fixture(), "https://www.kleinanzeigen.de/s-handy/k0")).toBeNull();
  });
});

describe("parsers", () => {
  it("prices", () => {
    expect(parsePrice("1.050 € VB")).toBe(1050);
    expect(parsePrice("45 €")).toBe(45);
    expect(parsePrice("12,50 €")).toBe(12);
    expect(parsePrice("VB")).toBeNull();
    expect(parsePrice("Zu verschenken")).toBe(0);
  });
  it("active since", () => {
    expect(parseActiveSince("Aktiv seit 03.04.2019")).toBe("2019-04-03");
    expect(parseActiveSince("Privater Nutzer")).toBeNull();
  });
});
