import { describe, expect, it } from "vitest";
import { FEEDS, parseDomainLines, runFeeds, type Feed } from "./feeds";

describe("parseDomainLines", () => {
  it("reads ČOI-style lines: domain;'reason'", () => {
    const csv = "crearis.online;'Jako provozovatel webu není uveden nikdo.'\r\nwww.Virellabll.com;'x'\n\n# comment\nhttps://oaknhome.com/shop\nkaputt\ncrearis.online";
    expect(parseDomainLines(csv)).toEqual(["crearis.online", "virellabll.com", "oaknhome.com"]);
  });
});

describe("runFeeds", () => {
  const feed: Feed = { ...FEEDS[0], key: "t", url: "https://feed.example/list.csv" };

  it("imports what it parsed", async () => {
    const fetchImpl = (async () => new Response("a-shop.cz\nb-shop.com\n")) as typeof fetch;
    const seen: string[][] = [];
    const r = await runFeeds([feed], async (_f, d) => (seen.push(d), { added: 2, removed: 0, total: 2 }), fetchImpl);
    expect(seen).toEqual([["a-shop.cz", "b-shop.com"]]);
    expect(r).toEqual([{ key: "t", status: "ok", added: 2, removed: 0, total: 2 }]);
  });

  it("never imports an empty or failed download", async () => {
    let called = false;
    const imp = async () => ((called = true), { added: 0, removed: 0, total: 0 });
    const empty = (async () => new Response("\n")) as typeof fetch;
    const failed = (async () => new Response("no", { status: 500 })) as typeof fetch;
    expect((await runFeeds([feed], imp, empty))[0]).toEqual({ key: "t", status: "error", reason: "empty" });
    expect((await runFeeds([feed], imp, failed))[0]).toEqual({ key: "t", status: "error", reason: "http 500" });
    expect(called).toBe(false);
  });

  it("ČOI is marked risky and names its source", () => {
    expect(FEEDS.find((f) => f.key === "coi")).toMatchObject({ kind: "risky", source: "Česká obchodní inspekce (ČOI)" });
  });
});
