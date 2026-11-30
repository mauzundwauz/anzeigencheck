import { describe, expect, it } from "vitest";
import { CREDIT_KIND, creditsOf, userIdOf } from "./stripe";

describe("creditsOf", () => {
  it("reads 1–10 credits of a single-analysis purchase", () => {
    expect(creditsOf({ kind: CREDIT_KIND, credits: "1" })).toBe(1);
    expect(creditsOf({ kind: CREDIT_KIND, credits: "10" })).toBe(10);
  });
  it("ignores other purchases and odd numbers", () => {
    expect(creditsOf({ kind: "other", credits: "1" })).toBeNull();
    expect(creditsOf({ kind: CREDIT_KIND, credits: "0" })).toBeNull();
    expect(creditsOf({ kind: CREDIT_KIND, credits: "11" })).toBeNull();
    expect(creditsOf({ kind: CREDIT_KIND, credits: "1.5" })).toBeNull();
    expect(creditsOf(null)).toBeNull();
  });
  it("accepts only uuid user ids", () => {
    expect(userIdOf({ user_id: "00000000-0000-0000-0000-0000000000c1" })).toBe("00000000-0000-0000-0000-0000000000c1");
    expect(userIdOf({ user_id: "x" })).toBeNull();
  });
});
