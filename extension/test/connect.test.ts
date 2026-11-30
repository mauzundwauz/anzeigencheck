import { describe, expect, it } from "vitest";
import { connectUrl } from "../src/connect";

describe("connectUrl", () => {
  const id = "00000000-0000-4000-8000-000000000001";
  it("puts the device id in the fragment and picks the locale", () => {
    expect(connectUrl("https://anzeigencheck.vercel.app", id, "de-DE")).toBe(
      `https://anzeigencheck.vercel.app/de/connect#device=${id}`,
    );
    expect(connectUrl("https://anzeigencheck.vercel.app", id, "fr")).toBe(
      `https://anzeigencheck.vercel.app/en/connect#device=${id}`,
    );
  });
});
