import { afterEach, describe, expect, it, vi } from "vitest";
import { mailConfigured, sendMail } from "./send";
import { escapeHtml, renderMailHtml, renderMailText, type MailContent } from "./template";

const content: MailContent = {
  lang: "de",
  preheader: "Vorschau",
  heading: "Eingangsbestätigung <Test>",
  paragraphs: ["Hallo,", "zweite Zeile"],
  rows: [["Name", "Erika & Max"]],
  button: { label: "Anmelden", url: "{{ .ConfirmationURL }}" },
  note: "Nicht du?",
  appendix: [{ title: "AGB", sections: [{ h: "§ 1", p: ["Text"] }] }],
  siteUrl: "https://anzeigenlupe.de/",
};

describe("template", () => {
  it("escapes text but keeps Supabase placeholders", () => {
    const html = renderMailHtml(content);
    expect(html).toContain("Eingangsbestätigung &lt;Test&gt;");
    expect(html).toContain("Erika &amp; Max");
    expect(html).toContain('href="{{ .ConfirmationURL }}"');
    expect(html).toContain('src="https://anzeigenlupe.de/email/logo.png"');
    expect(html).toContain("https://anzeigenlupe.de/de/imprint");
    expect(escapeHtml('"<a>"')).toBe("&quot;&lt;a&gt;&quot;");
  });
  it("has a plain-text twin with rows, link and appendix", () => {
    const text = renderMailText(content);
    expect(text).toContain("Name: Erika & Max");
    expect(text).toContain("Anmelden: {{ .ConfirmationURL }}");
    expect(text).toContain("AGB".toUpperCase());
  });
});

describe("sendMail", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("is off without SMTP host or password", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("SMTP_PASS", "");
    expect(mailConfigured()).toBe(false);
    expect(await sendMail({ to: "a@b.de", subject: "s", text: "t" })).toBe(false);
  });
  it("sends text and html from SMTP_FROM and reports failures", async () => {
    vi.stubEnv("SMTP_FROM", "Anzeigenlupe <hallo@anzeigenlupe.de>");
    const via = { sendMail: vi.fn().mockResolvedValue({}) };
    expect(await sendMail({ to: "a@b.de", subject: "s", text: "t", html: "<p>t</p>", replyTo: "c@d.de" }, via)).toBe(true);
    expect(via.sendMail).toHaveBeenCalledWith({
      from: "Anzeigenlupe <hallo@anzeigenlupe.de>", to: "a@b.de", subject: "s", text: "t", html: "<p>t</p>", replyTo: "c@d.de",
    });
    via.sendMail.mockRejectedValueOnce(new Error("535 auth"));
    expect(await sendMail({ to: "a@b.de", subject: "s", text: "t" }, via)).toBe(false);
  });
});

describe("Supabase templates", () => {
  it("files match the source (npm run mail:templates)", async () => {
    const { readFileSync } = await import("node:fs");
    const { AUTH_TEMPLATES, renderAuthTemplate } = await import("./auth-templates");
    for (const t of AUTH_TEMPLATES) {
      expect(readFileSync(`supabase/templates/${t.id}.html`, "utf8")).toBe(renderAuthTemplate(t));
      expect(renderAuthTemplate(t)).toMatch(/\{\{ \.(ConfirmationURL|Token) \}\}/);
    }
  });
});
