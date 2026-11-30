import { describe, expect, it } from "vitest";
import { buildUserMessage, toResult } from "./analyze";
import { analyzeRequestSchema } from "./schema";

const deviceId = "6f1c2a9e-1b2c-4d3e-8f90-123456789abc";

describe("AI analysis", () => {
  it("redacts again on the server and wraps texts as data", () => {
    const req = analyzeRequestSchema.parse({
      deviceId,
      lang: "de",
      kind: "listing",
      listing: {
        title: "iPhone 15 Pro",
        price: 300,
        description: "Nur Versand. Zahlung an DE89 3704 0044 0532 0130 00, Fragen an 0151 2345678.",
        isCommercial: false,
        shippingOnly: true,
        accountAgeDays: 12,
      },
      findings: ["advance_payment", "off_platform_contact"],
    });
    const msg = buildUserMessage(req);
    expect(msg).not.toMatch(/DE89|0151/);
    expect(msg).toContain("[IBAN]");
    expect(msg).toContain("<listing>");
    expect(msg).toContain("account 12 days old");
    expect(msg).toContain("Rule-based findings: advance_payment, off_platform_contact");
  });

  it("needs the content that matches the kind", () => {
    expect(analyzeRequestSchema.safeParse({ deviceId, lang: "en", kind: "chat", findings: [] }).success).toBe(false);
    expect(
      analyzeRequestSchema.safeParse({ deviceId, lang: "en", kind: "chat", chat: "Please click the link to receive your money", findings: [] })
        .success,
    ).toBe(true);
  });

  it("clamps the score and derives the level", () => {
    const r = toResult({ risk_score: 140, red_flags: [], price_assessment: "  ", recommendation: "Abholen und bar zahlen." });
    expect(r).toMatchObject({ riskScore: 100, level: "high", priceAssessment: null });
    expect(toResult({ risk_score: 30, red_flags: [], price_assessment: null, recommendation: "" }).level).toBe("medium");
  });
});
