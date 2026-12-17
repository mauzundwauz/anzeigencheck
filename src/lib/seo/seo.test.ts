import { describe, expect, it } from "vitest";
import { INDEXED_PATHS, pageAlternates, sitemapEntries } from "./seo";

describe("seo", () => {
  it("never lists or links a redirecting URL", () => {
    const urls = sitemapEntries().flatMap((e) => [e.url, ...Object.values(e.alternates?.languages ?? {})]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url).toMatch(/^https:\/\/[^/]+\/(de|en)(\/[a-z-]+)?$/);
  });

  it("has one entry per page and locale", () => {
    expect(sitemapEntries()).toHaveLength(INDEXED_PATHS.length * 2);
  });

  it("gives each page a self-referencing canonical", () => {
    expect(pageAlternates("en", "/check")).toEqual({
      canonical: "https://anzeigenlupe.de/en/check",
      languages: {
        de: "https://anzeigenlupe.de/de/check",
        en: "https://anzeigenlupe.de/en/check",
        "x-default": "https://anzeigenlupe.de/de/check",
      },
    });
  });
});
