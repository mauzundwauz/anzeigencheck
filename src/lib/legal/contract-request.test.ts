import { afterEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "@/lib/mail";
import { formatDay, formatReceived, parseContractRequest, requestLines } from "./contract-request";
import { consentMetadata, hasConsent, LEGAL_VERSION } from "./consent";

const form = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, val] of Object.entries(v)) f.set(k, val);
  return f;
};
const base = { mode: "cancel", name: "Erika Muster", email: "Erika@Example.de", contract: "pro", locale: "de" };
const labels = new Proxy({}, { get: (_t, k) => String(k) }) as Record<string, string>;

describe("parseContractRequest", () => {
  it("accepts a regular cancellation and normalises the e-mail", () => {
    const r = parseContractRequest(form(base));
    expect(r?.email).toBe("erika@example.de");
    expect(r?.cancelType).toBe("regular");
  });
  it("refuses an extraordinary cancellation without reason", () => {
    expect(parseContractRequest(form({ ...base, cancelType: "extraordinary" }))).toBeNull();
    expect(parseContractRequest(form({ ...base, cancelType: "extraordinary", reason: "Umzug ins Ausland" }))).not.toBeNull();
  });
  it("cancels only the subscription, withdraws both", () => {
    expect(parseContractRequest(form({ ...base, contract: "single" }))).toBeNull();
    expect(parseContractRequest(form({ ...base, mode: "withdraw", contract: "single" }))).not.toBeNull();
  });
  it("refuses bad e-mail, short name and malformed dates", () => {
    expect(parseContractRequest(form({ ...base, email: "nope" }))).toBeNull();
    expect(parseContractRequest(form({ ...base, name: "E" }))).toBeNull();
    expect(parseContractRequest(form({ ...base, cancelDate: "31.12.2026" }))).toBeNull();
  });
  it("describes the request with the date in words", () => {
    const r = parseContractRequest(form({ ...base, cancelDate: "2026-12-31" }));
    expect(r).not.toBeNull();
    const lines = requestLines(r!, labels);
    expect(lines).toContain("cancelDate: 31. Dezember 2026");
    expect(lines.some((l) => l.startsWith("accountEmail"))).toBe(false);
  });
});

describe("formatting", () => {
  it("states the time of receipt in German time", () => {
    expect(formatReceived(new Date("2026-11-30T19:05:00Z"), "de")).toBe("30. November 2026 um 20:05 Uhr");
    expect(formatDay("2026-01-02", "en")).toBe("January 2, 2026");
  });
});

describe("consent", () => {
  it("needs the ticked box and records the version", () => {
    expect(hasConsent(form({ consent: "1" }))).toBe(true);
    expect(hasConsent(form({}))).toBe(false);
    expect(hasConsent(null)).toBe(false);
    expect(consentMetadata("en")).toEqual({ consent: "immediate_start", consent_version: LEGAL_VERSION, locale: "en" });
  });
});

describe("sendMail", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("sends nothing without a key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchImpl = vi.fn();
    expect(await sendMail({ to: "a@b.de", subject: "s", text: "t" }, fetchImpl)).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("posts to Resend and reports the result", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("MAIL_FROM", "Anzeigenlupe <hallo@anzeigenlupe.de>");
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await sendMail({ to: "a@b.de", subject: "s", text: "t", replyTo: "c@d.de" }, fetchImpl)).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(String(init.body))).toEqual({ from: "Anzeigenlupe <hallo@anzeigenlupe.de>", to: ["a@b.de"], subject: "s", text: "t", reply_to: "c@d.de" });
    fetchImpl.mockResolvedValueOnce(new Response("{}", { status: 422 }));
    expect(await sendMail({ to: "a@b.de", subject: "s", text: "t" }, fetchImpl)).toBe(false);
  });
});
