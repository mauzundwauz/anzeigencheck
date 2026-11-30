import { describe, expect, it } from "vitest";
import { redactPII } from "./redact";

describe("redactPII", () => {
  it("removes IBAN, email, phone, address and postcode", () => {
    const out = redactPII(
      "Überweis an DE89 3704 0044 0532 0130 00, Mail max.muster@web.de, Tel. 0151 2345678 oder +49 30 1234567. Abholung Hauptstraße 12a, 10115 Berlin.",
    );
    expect(out).toBe(
      "Überweis an [IBAN], Mail [E-MAIL], Tel. [TELEFON] oder [TELEFON]. Abholung [ADRESSE], [ORT].",
    );
  });

  it("removes known names, introductions and sign-offs", () => {
    const out = redactPII("Hallo, mein Name ist Jana Schmidt. Max Müller hat mir das Rad verkauft.\nLiebe Grüße\nJana", ["Max Müller"]);
    expect(out).not.toMatch(/Jana|Schmidt|Max|Müller/);
    expect(out).toContain("mein Name ist [NAME]");
  });

  it("keeps link hosts and scam signals", () => {
    const out = redactPII("Klicke hier: https://kleinanzeigen-sicher.shop/pay?id=abc&name=jana und zahl per Paysafe");
    expect(out).toBe("Klicke hier: https://kleinanzeigen-sicher.shop/… und zahl per Paysafe");
  });

  it("leaves ordinary listing text alone", () => {
    const text = "Rennrad 28 Zoll, 2 Jahre alt, 350 Euro VB. Nur Abholung, kein Versand.";
    expect(redactPII(text, [null])).toBe(text);
  });
});
