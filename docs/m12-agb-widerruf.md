# M12 · AGB, Widerruf und Kündigungsbutton

**Entwurf.** Die Texte sind nach gesetzlichen Mustern und üblicher Praxis formuliert, aber nicht anwaltlich geprüft. Vor dem Live-Schalten echter Zahlungen von einer Anwältin/einem Anwalt oder einem AGB-Dienst (z. B. IT-Recht Kanzlei, Händlerbund, Trusted Shops) prüfen lassen.

## So sieht es aus

- `/de/terms` AGB, `/de/withdrawal` Widerrufsbelehrung mit Muster-Widerrufsformular.
- `/de/cancel` „Verträge hier kündigen“ (§ 312k BGB) und `/de/withdraw` „Vertrag widerrufen“ (Widerrufsfunktion, § 356a BGB, seit 19.06.2026): ohne Anmeldung, Schritt 1 Angaben, Schritt 2 Bestätigung mit „Jetzt kündigen“ bzw. „Widerruf bestätigen“, danach Eingangsbestätigung mit Datum und Uhrzeit auf der Seite und per E-Mail.
- Beide Knöpfe stehen dauerhaft in der Fußzeile jeder Seite, im Konto zusätzlich neben „Abo verwalten“.
- Konto: vor „Pro holen“ und „Einzelanalyse kaufen“ ein Pflicht-Häkchen „sofortiger Beginn, Kenntnis vom Erlöschen des Widerrufsrechts“ plus Hinweis auf AGB und Widerrufsbelehrung.
- Nach dem Kauf eine Vertragsbestätigung per E-Mail mit Inhalt, Preis, Zustimmungstext, AGB und Widerrufsbelehrung im Volltext (dauerhafter Datenträger, § 312f BGB).

![Kündigen, Bestätigungsschritt](m12-kuendigen.png)
![Widerrufsbelehrung](m12-widerrufsbelehrung.png)

## Technik

- Texte: `messages/*.json` → `legal` (de verbindlich, en Übersetzung). Version der Zustimmung: `LEGAL_VERSION` in `src/lib/legal/consent.ts`; bei Textänderung hochsetzen.
- Formular: `src/components/legal/contract-form.tsx`, Server-Action `src/lib/legal/actions.ts`, Prüfung `src/lib/legal/contract-request.ts` (zod). Spam-Schutz wie Login (Honeypot, Mindestzeit, Turnstile falls eingerichtet).
- Keine Speicherung: Kündigung/Widerruf gehen als E-Mail an `hallo@anzeigenlupe.de` (Antwort-an = Kunde) und als Eingangsbestätigung an den Kunden. Bearbeitung von Hand in Stripe (Abo kündigen bzw. erstatten), weil ein Formular ohne Login sonst fremde Abos beenden könnte. Schlägt die E-Mail an uns fehl, sieht der Kunde einen Fehler und die Kontaktadresse.
- E-Mail: `src/lib/mail.ts` über Resend (`RESEND_API_KEY`, `MAIL_FROM`). Ohne Schlüssel funktionieren die Formulare nicht (Fehlermeldung) und es gibt keine Vertragsbestätigung.
- Checkout: `/api/billing/checkout` und `/api/billing/credit` lehnen ohne `consent=1` ab (`?billing=consent`), schreiben `consent`, `consent_version`, `locale` in die Stripe-Metadaten und zeigen unter dem Bezahlknopf den AGB-Hinweis (`custom_text`).
- Webhook: Vertragsbestätigung nach `checkout.session.completed` (Abo) bzw. nach erstmaliger Gutschrift der Einzelanalyse (`grant_credits` = true, also genau einmal je Kauf).

## Einrichtung (Thomas)

1. Resend-Konto, Domain `anzeigenlupe.de` verifizieren (DNS-Einträge bei Vercel), API-Key anlegen.
2. Vercel (Production): `RESEND_API_KEY`, optional `MAIL_FROM="Anzeigenlupe <hallo@anzeigenlupe.de>"`.
3. Texte prüfen lassen, offene Punkte unten klären.

## Offene Punkte für die Prüfung

- Du-Form in der Widerrufsbelehrung statt Muster-„Sie“ (Gesetzlichkeitsfiktion).
- Stripe-Bezahlknopf heißt „Abonnieren“/„Bezahlen“, nicht „zahlungspflichtig bestellen“ (§ 312j Abs. 3 BGB); Hinweistext steht darunter.
- Kündigungsbestätigung nennt „Ende des laufenden Abrechnungsmonats“ statt eines konkreten Datums (§ 312k Abs. 4 BGB), weil ohne Login kein Abo zugeordnet wird.
- Einordnung der Einzelanalyse (Dienstleistung vs. digitaler Inhalt) und Wertersatz beim Pro-Widerruf.
- Wortlaut der Widerrufsfunktion nach der Umsetzung der EU-Richtlinie 2023/2673.

## Test

- `npm run gate` (u. a. `src/lib/legal/contract-request.test.ts`: Formularprüfung, Datumsformat, Zustimmung, Resend-Aufruf).
- Von Hand: `/de/cancel` ausfüllen → Bestätigungsschritt → „Jetzt kündigen“; mit Resend kommen zwei E-Mails, ohne erscheint die Fehlermeldung.
