import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { samePhotoHits } from "./photo-compare";
import type { SearchHit } from "./types";

/** A 400x300 test photo: light background with a dark block at (x, y). */
async function photo(x: number, y: number, bg = 230): Promise<Buffer> {
  const block = await sharp({ create: { width: 120, height: 140, channels: 3, background: { r: 20, g: 20, b: 20 } } }).png().toBuffer();
  const stripe = await sharp({ create: { width: 400, height: 30, channels: 3, background: { r: 120, g: 60, b: 30 } } }).png().toBuffer();
  return sharp({ create: { width: 400, height: 300, channels: 3, background: { r: bg, g: bg, b: bg } } })
    .composite([
      { input: block, left: x, top: y },
      { input: stripe, left: 0, top: 250 },
    ])
    .jpeg()
    .toBuffer();
}

const OWN = "https://images1.vinted.net/t/own.jpeg";
const hit = (n: string, thumbnail?: string): SearchHit => ({ title: n, url: `https://shop.example/${n}`, source: n, ...(thumbnail ? { thumbnail } : {}) });

async function setup() {
  const own = await photo(60, 40);
  const files: Record<string, Buffer> = {
    [OWN]: own,
    // the same photo, smaller and recompressed
    "https://encrypted-tbn0.gstatic.com/same": await sharp(own).resize(160, 120).jpeg({ quality: 60 }).toBuffer(),
    // the same photo as a square centre crop
    "https://serpapi.com/searches/x/images/square.jpeg": await sharp(own).extract({ left: 50, top: 0, width: 300, height: 300 }).resize(150, 150).toBuffer(),
    // a different photo of a similar-looking thing
    "https://encrypted-tbn0.gstatic.com/other": await sharp(await photo(250, 120, 180)).resize(160, 120).toBuffer(),
  };
  const fetchImpl = (async (input: URL | RequestInfo) => {
    const buf = files[String(input)];
    return buf ? new Response(new Uint8Array(buf), { status: 200 }) : new Response("no", { status: 404 });
  }) as typeof fetch;
  return fetchImpl;
}

describe("samePhotoHits", () => {
  it("keeps the same photo (resized or square-cropped) and drops a different photo", async () => {
    const fetchImpl = await setup();
    const hits = [
      hit("same", "https://encrypted-tbn0.gstatic.com/same"),
      hit("square", "https://serpapi.com/searches/x/images/square.jpeg"),
      hit("other", "https://encrypted-tbn0.gstatic.com/other"),
    ];
    const kept = await samePhotoHits(OWN, hits, fetchImpl);
    expect(kept.map((h) => h.title)).toEqual(["same", "square"]);
  });

  it("keeps hits it cannot compare (no thumbnail, foreign host, load error, own photo missing)", async () => {
    const fetchImpl = await setup();
    const hits = [hit("none"), hit("foreign", "https://evil.example/x.jpg"), hit("broken", "https://encrypted-tbn0.gstatic.com/missing")];
    expect((await samePhotoHits(OWN, hits, fetchImpl)).length).toBe(3);
    const other = [hit("other", "https://encrypted-tbn0.gstatic.com/other")];
    expect((await samePhotoHits("https://images1.vinted.net/t/gone.jpeg", other, fetchImpl)).length).toBe(1);
  });

  it("never fetches thumbnails from hosts outside Google/SerpApi", async () => {
    const fetchImpl = await setup();
    const seen: string[] = [];
    const spy = (async (input: URL | RequestInfo, init?: RequestInit) => {
      seen.push(String(input));
      return fetchImpl(input, init);
    }) as typeof fetch;
    await samePhotoHits(OWN, [hit("foreign", "https://evil.example/x.jpg")], spy);
    expect(seen).toEqual([OWN]);
  });
});
