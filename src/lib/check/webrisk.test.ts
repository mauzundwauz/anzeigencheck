import { describe, expect, it } from "vitest";
import { checkLinks, extractLinks, linkFindings, MAX_LINKS, normalizeLink } from "./webrisk";

describe("normalizeLink", () => {
  it("drops query, fragment and trailing punctuation", () => {
    expect(normalizeLink("https://Pay-Sicher.shop/pay?id=1&name=jana#x")).toBe("https://pay-sicher.shop/pay");
    expect(normalizeLink("https://evil.top/a).")).toBe("https://evil.top/a");
  });

  it("ignores own hosts and non-http links", () => {
    expect(normalizeLink("https://www.kleinanzeigen.de/s-anzeige/x/1")).toBeNull();
    expect(normalizeLink("https://www.willhaben.at/iad/x")).toBeNull();
    expect(normalizeLink("https://www.vinted.de/items/1")).toBeNull();
    expect(normalizeLink("https://vinted.de-pay.shop/x")).toBe("https://vinted.de-pay.shop/x");
    expect(normalizeLink("javascript:alert(1)")).toBeNull();
    expect(normalizeLink("not a url")).toBeNull();
  });

  it("does not treat look-alike hosts as own hosts", () => {
    expect(normalizeLink("https://kleinanzeigen.de.evil.top/x")).toBe("https://kleinanzeigen.de.evil.top/x");
    expect(normalizeLink("https://my-kleinanzeigen.de/x")).toBe("https://my-kleinanzeigen.de/x");
  });
});

describe("extractLinks", () => {
  it("finds, deduplicates and caps links", () => {
    expect(extractLinks("a https://x.top/p?a=1 b https://x.top/p?a=2 c https://www.kleinanzeigen.de/m")).toEqual(["https://x.top/p"]);
    const many = Array.from({ length: 8 }, (_, i) => `https://h${i}.top/`).join(" ");
    expect(extractLinks(many)).toHaveLength(MAX_LINKS);
  });
});

const fakeFetch = (answers: Record<string, unknown>, status = 200): typeof fetch =>
  (async (input: RequestInfo | URL) => {
    const uri = new URL(String(input)).searchParams.get("uri") ?? "";
    return new Response(JSON.stringify(answers[uri] ?? {}), { status });
  }) as typeof fetch;

describe("checkLinks", () => {
  it("is skipped without key or links", async () => {
    expect(await checkLinks(["https://x.top/"], undefined)).toEqual({ status: "skipped", dangerous: [] });
    expect(await checkLinks([], "key")).toEqual({ status: "skipped", dangerous: [] });
  });

  it("reports only links with threats", async () => {
    const r = await checkLinks(
      ["https://ok.top/", "https://bad.top/pay"],
      "key",
      fakeFetch({ "https://bad.top/pay": { threat: { threatTypes: ["SOCIAL_ENGINEERING"] } } }),
    );
    expect(r).toEqual({ status: "ok", dangerous: [{ url: "https://bad.top/pay", host: "bad.top", threats: ["SOCIAL_ENGINEERING"] }] });
    expect(linkFindings(r)).toEqual([{ code: "dangerous_link", weight: 50, params: { host: "bad.top" } }]);
  });

  it("sends only the normalised link and the threat types", async () => {
    const seen: string[] = [];
    const spy = (async (input: RequestInfo | URL) => {
      seen.push(String(input));
      return new Response("{}");
    }) as typeof fetch;
    await checkLinks(["https://x.top/p"], "key", spy);
    const url = new URL(seen[0]);
    expect(url.origin + url.pathname).toBe("https://webrisk.googleapis.com/v1/uris:search");
    expect(url.searchParams.get("uri")).toBe("https://x.top/p");
    expect(url.searchParams.getAll("threatTypes")).toEqual(["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"]);
  });

  it("returns error on API failure", async () => {
    expect(await checkLinks(["https://x.top/"], "key", fakeFetch({}, 403))).toEqual({ status: "error", dangerous: [] });
    expect(linkFindings({ status: "error", dangerous: [] })).toEqual([]);
  });
});
