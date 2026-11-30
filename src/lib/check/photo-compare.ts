import sharp from "sharp";
import type { SearchHit } from "./types";

/**
 * Google Lens "exact matches" also returns other photos of the same product
 * when it looks alike (branded bags, sneakers, phones on a white background).
 * Those say nothing about a copied listing. So every hit's thumbnail is
 * compared with the listing photo by a perceptual hash (dHash), and hits
 * that are clearly a different photo are dropped.
 *
 * Fail-open: if the listing photo or a thumbnail cannot be loaded, the hit
 * stays, so a real copy is never hidden by a network hiccup. Nothing is
 * stored; the images only live for this call.
 */

/** Max differing bits of 64 for "same photo" (rescaled, recompressed, slightly cropped). */
export const SAME_PHOTO_MAX_DISTANCE = 12;

const TIMEOUT_MS = 4_000;
const MAX_BYTES = 8 * 1024 * 1024;

/** Thumbnails are only fetched from Google/SerpApi image hosts (no arbitrary URLs from the response). */
const THUMB_HOST = /(^|\.)(serpapi\.com|gstatic\.com|googleusercontent\.com)$/i;

type Fetch = typeof fetch;

/** 64-bit difference hash of an image region: 9x8 grayscale, one bit per horizontal neighbour pair. */
async function dHash(input: sharp.Sharp): Promise<bigint> {
  const px = await input.grayscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let hash = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      hash = (hash << 1n) | (px[y * 9 + x] > px[y * 9 + x + 1] ? 1n : 0n);
    }
  }
  return hash;
}

export function hammingDistance(a: bigint, b: bigint): number {
  let v = a ^ b;
  let n = 0;
  while (v) {
    n += Number(v & 1n);
    v >>= 1n;
  }
  return n;
}

/** Hashes of the whole image and of its centre square (thumbnails are often cropped square). */
export async function photoHashes(buf: Buffer): Promise<bigint[]> {
  const meta = await sharp(buf).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  const hashes = [await dHash(sharp(buf))];
  if (w > 0 && h > 0 && w !== h) {
    const side = Math.min(w, h);
    hashes.push(await dHash(sharp(buf).extract({ left: Math.floor((w - side) / 2), top: Math.floor((h - side) / 2), width: side, height: side })));
  }
  return hashes;
}

async function load(url: string, fetchImpl: Fetch): Promise<Buffer | null> {
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 0 && buf.length <= MAX_BYTES ? buf : null;
  } catch {
    return null;
  }
}

async function hashesOf(url: string, fetchImpl: Fetch): Promise<bigint[] | null> {
  const buf = await load(url, fetchImpl);
  if (!buf) return null;
  try {
    return await photoHashes(buf);
  } catch {
    return null;
  }
}

function allowedThumbnail(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && THUMB_HOST.test(u.hostname);
  } catch {
    return false;
  }
}

/** Keeps hits whose thumbnail is the listing photo (or cannot be compared). */
export async function samePhotoHits(listingImageUrl: string | undefined, hits: SearchHit[], fetchImpl: Fetch = fetch): Promise<SearchHit[]> {
  if (!listingImageUrl || hits.length === 0) return hits;
  const own = await hashesOf(listingImageUrl, fetchImpl);
  if (!own) return hits;
  const keep = await Promise.all(
    hits.map(async (h) => {
      if (!allowedThumbnail(h.thumbnail)) return true;
      const theirs = await hashesOf(h.thumbnail, fetchImpl);
      if (!theirs) return true;
      const best = Math.min(...own.flatMap((a) => theirs.map((b) => hammingDistance(a, b))));
      return best <= SAME_PHOTO_MAX_DISTANCE;
    }),
  );
  return hits.filter((_, i) => keep[i]);
}
