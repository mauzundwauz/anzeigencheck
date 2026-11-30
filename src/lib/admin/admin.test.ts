import { describe, expect, it } from "vitest";
import { fillDays, giftEndOfDay } from "./admin";

describe("admin daily numbers", () => {
  it("fills missing days with zeros and sums kinds", () => {
    const rows = [
      { day: "2026-11-29", kind: "check", allowed: 5, refused: 1, devices: 3 },
      { day: "2026-11-30", kind: "check", allowed: 2, refused: 0, devices: 2 },
      { day: "2026-11-30", kind: "ai", allowed: 4, refused: 2, devices: 1 },
      { day: "2026-10-01", kind: "check", allowed: 99, refused: 0, devices: 9 },
    ];
    const days = fillDays(rows, 3, new Date("2026-11-30T10:00:00Z"));
    expect(days.map((d) => d.day)).toEqual(["2026-11-28", "2026-11-29", "2026-11-30"]);
    expect(days[0]).toMatchObject({ checks: 0, refused: 0 });
    expect(days[1]).toMatchObject({ checks: 5, devices: 3, refused: 1 });
    expect(days[2]).toMatchObject({ checks: 2, ai: 4, devices: 2, refused: 2 });
  });
});

describe("gift end date", () => {
  it("is empty without a date", () => {
    expect(giftEndOfDay("")).toBeNull();
  });
  it("ends at the end of the day in German time", () => {
    expect(giftEndOfDay("2026-12-31")).toBe("2026-12-31T22:59:59.000Z"); // winter, UTC+1
    expect(giftEndOfDay("2027-07-01")).toBe("2027-07-01T21:59:59.000Z"); // summer, UTC+2
  });
  it("rejects malformed and impossible dates", () => {
    expect(giftEndOfDay("31.12.2026")).toBe("invalid");
    expect(giftEndOfDay("2026-02-30")).toBe("invalid");
  });
});
