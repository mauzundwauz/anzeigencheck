import { z } from "zod";

/**
 * Validation of what the extension sends. Image URLs are restricted to the
 * platform's image CDN so the API (and its paid search quota) cannot be
 * used as a generic reverse image search for arbitrary pictures.
 */
export const ALLOWED_IMAGE_HOSTS = ["img.kleinanzeigen.de"];
const LISTING_HOSTS = ["www.kleinanzeigen.de", "kleinanzeigen.de"];

const httpsUrlOn = (hosts: string[]) =>
  z
    .string()
    .url()
    .max(2048)
    .refine((u) => {
      try {
        const url = new URL(u);
        return url.protocol === "https:" && hosts.includes(url.hostname);
      } catch {
        return false;
      }
    }, "host not allowed");

export const adSnapshotSchema = z.object({
  platform: z.literal("kleinanzeigen"),
  url: httpsUrlOn(LISTING_HOSTS),
  adId: z.string().regex(/^\d{6,14}$/).nullable(),
  title: z.string().max(300),
  price: z.number().int().min(0).max(10_000_000).nullable(),
  description: z.string().max(10_000),
  imageUrls: z.array(httpsUrlOn(ALLOWED_IMAGE_HOSTS)).max(5),
  seller: z.object({
    name: z.string().max(200).nullable(),
    activeSince: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    isCommercial: z.boolean(),
  }),
  shippingOnly: z.boolean(),
});

export const checkRequestSchema = z.object({
  /** Random id the extension creates once; hashed before it touches the database. */
  deviceId: z.string().uuid(),
  ad: adSnapshotSchema,
});

export type CheckRequest = z.infer<typeof checkRequestSchema>;

/** Chat link check: only normalised links (scheme, host, path) are accepted. */
export const linksRequestSchema = z.object({
  deviceId: z.string().uuid(),
  urls: z.array(z.string().max(2048)).min(1).max(5),
});
