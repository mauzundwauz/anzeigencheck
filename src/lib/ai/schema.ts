import { z } from "zod";

/**
 * What the extension sends for the AI analysis (Pro). Texts arrive already
 * redacted (`redactPII` in the browser); the API redacts again before the
 * model sees them. The seller name and image URLs are never part of it.
 */
export const analyzeRequestSchema = z
  .object({
    deviceId: z.string().uuid(),
    lang: z.enum(["de", "en"]),
    kind: z.enum(["listing", "chat"]),
    listing: z
      .object({
        title: z.string().max(300),
        price: z.number().int().min(0).max(10_000_000).nullable(),
        description: z.string().max(10_000),
        isCommercial: z.boolean(),
        shippingOnly: z.boolean(),
        accountAgeDays: z.number().int().min(0).max(20_000).nullable(),
      })
      .optional(),
    chat: z.string().min(20).max(8_000).optional(),
    /** Finding codes the rule-based check already produced, as context. */
    findings: z.array(z.string().regex(/^[a-z_]{3,40}$/)).max(20),
  })
  .refine((r) => (r.kind === "listing" ? !!r.listing : !!r.chat), "content missing for kind");

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

export type AnalyzeResult = {
  riskScore: number;
  level: "low" | "medium" | "high";
  redFlags: Array<{ title: string; explanation: string }>;
  priceAssessment: string | null;
  recommendation: string;
};
