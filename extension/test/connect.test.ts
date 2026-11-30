import { describe, expect, it } from "vitest";
import { connectUrl, creditUrl } from "../src/connect";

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

describe("creditUrl", () => {
  it("points to the single analysis on the account page, without device id", () => {
    expect(creditUrl("https://anzeigenlupe.de", "de")).toBe("https://anzeigenlupe.de/de/account#einzelanalyse");
    expect(creditUrl("https://anzeigenlupe.de", "en-GB")).toBe("https://anzeigenlupe.de/en/account#einzelanalyse");
  });
});
