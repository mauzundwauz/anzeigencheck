import { z } from "zod";
import { isPlatformImage, isPlatformListingUrl, PLATFORM_IDS } from "./platforms";

/**
 * Validation of what the extension sends. Listing and image URLs must belong
 * to the platform the snapshot names, so the API (and its paid search quota)
 * cannot be used as a generic reverse image search for arbitrary pictures.
 */
export const adSnapshotSchema = z
  .object({
    platform: z.enum(PLATFORM_IDS).default("kleinanzeigen"), // extensions before 0.5.0 send no platform
    url: z.string().url().max(2048),
    // Kleinanzeigen/willhaben/Vinted/eBay use digits, markt.de short hex ids
    adId: z.string().regex(/^[0-9a-z]{6,14}$/).nullable(),
    title: z.string().max(300),
    price: z.number().int().min(0).max(10_000_000).nullable(),
    description: z.string().max(10_000),
    imageUrls: z.array(z.string().url().max(2048)).max(5),
    seller: z.object({
      name: z.string().max(200).nullable(),
      activeSince: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
      isCommercial: z.boolean(),
      ratingCount: z.number().int().min(0).max(100_000_000).nullable().optional(),
    }),
    shippingOnly: z.boolean(),
    location: z.string().max(120).nullable().optional(),
  })
  .superRefine((ad, ctx) => {
    if (!isPlatformListingUrl(ad.platform, ad.url)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["url"], message: "host not allowed" });
    }
    ad.imageUrls.forEach((u, i) => {
      if (!isPlatformImage(ad.platform, u)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["imageUrls", i], message: "host not allowed" });
      }
    });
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
