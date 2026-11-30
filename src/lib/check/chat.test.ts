import { describe, expect, it } from "vitest";
import { evaluateChat } from "./chat";

const codes = (text: string) => evaluateChat(text).findings.map((f) => f.code);

describe("evaluateChat", () => {
  it("flags the fake 'Sicher bezahlen' link trick", () => {
    const r = evaluateChat(
      "Hallo, ich habe schon bezahlt. Bitte klicke auf den Link, um dein Geld zu erhalten: https://kleinanzeigen-sicher-bezahlen.shop/pay?id=1",
    );
    expect(r.findings.map((f) => f.code)).toEqual(["fake_payment_confirmation", "phishing_link"]);
    expect(r.level).toBe("high");
  });

  it("flags requests for card data, SMS codes and ID photos", () => {
    expect(codes("Gib bitte deine Kartennummer und die CVV ein")).toContain("sensitive_data_request");
    expect(codes("Schick mir den SMS-Code, den du gleich bekommst")).toContain("sensitive_data_request");
    expect(codes("Kannst du mir ein Foto von deinem Ausweis schicken?")).toContain("identity_request");
  });

  it("flags overpayment and courier stories, also with umlauts", () => {
    expect(codes("Ich habe aus Versehen 200 Euro zu viel überwiesen, bitte schick die Differenz zurück")).toContain("overpayment");
    expect(codes("Die Abholung erfolgt über Kurier, er bringt das Geld")).toContain("courier_story");
    expect(codes("Öffne den Link und gib deine Daten ein")).toContain("fake_payment_confirmation");
  });

  it("stays quiet on a normal chat", () => {
    const r = evaluateChat(
      "Hallo, ist das Fahrrad noch da? Ich könnte morgen um 18 Uhr zur Abholung kommen und bar zahlen. Gruß",
    );
    expect(r.findings).toEqual([]);
    expect(r.level).toBe("low");
    expect(codes("Ich habe schon überwiesen, schickst du es mit DHL?")).toEqual([]);
    expect(codes("Kein Link, nur ein Hinweis: Kleinanzeigen-Link https://www.kleinanzeigen.de/s-anzeige/x/123")).toEqual([]);
  });
});
