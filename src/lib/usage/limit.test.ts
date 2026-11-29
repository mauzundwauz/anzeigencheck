import { describe, expect, it } from "vitest";
import { consumeInMemory, hashDeviceId } from "./limit";

describe("usage limit", () => {
  it("hashes device ids with a secret", () => {
    const id = "6f1c1f0e-4c1a-4b8e-9a51-0f6f7e7f0a11";
    expect(hashDeviceId(id, "s1")).toHaveLength(64);
    expect(hashDeviceId(id, "s1")).not.toBe(hashDeviceId(id, "s2"));
    expect(hashDeviceId(id, "s1")).not.toContain(id);
  });

  it("in-memory limiter refuses beyond the limit", () => {
    const h = "x".repeat(64);
    expect(consumeInMemory(h, 2, "2026-11-29")).toMatchObject({ allowed: true, remaining: 1 });
    expect(consumeInMemory(h, 2, "2026-11-29")).toMatchObject({ allowed: true, remaining: 0 });
    expect(consumeInMemory(h, 2, "2026-11-29")).toMatchObject({ allowed: false, remaining: 0 });
    expect(consumeInMemory(h, 2, "2026-11-30")).toMatchObject({ allowed: true });
  });
});
