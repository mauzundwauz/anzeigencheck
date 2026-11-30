# M5c – KI-Analyse mit Claude (Pro)

## So sieht es aus

Unter dem Prüfergebnis (Anzeige und Chat) steht „KI-Analyse starten (Pro)“. Pro-Nutzer bekommen
nach ein paar Sekunden eine Risiko-Einschätzung von 0 bis 100, bis zu fünf konkrete Warnzeichen,
eine Einschätzung des Preises im Vergleich zum üblichen Gebrauchtpreis und eine Empfehlung.
Ohne Pro erscheint „Die KI-Analyse gibt es mit Pro“ mit dem Link zum Konto.

Formuliert wird immer als unverbindliche Einschätzung, nie als Urteil über eine Person.

![](m5-ki.png)

## Datenschutz

- Gesendet wird nur auf Klick. Vorher entfernt `redactPII` im Browser Namen (Verkäufername von
  der Seite, Vorstellungen, Grußformeln), IBAN, E-Mail, Telefonnummern, Straße mit Hausnummer und
  PLZ mit Ort. Bei Links bleibt nur die Domain. Die API schwärzt zur Sicherheit noch einmal.
- Nie gesendet: Verkäufername, Bild-URLs, Anzeigen-URL.
- Nichts wird gespeichert oder geloggt, nur der Tageszähler für `<Gerät>:ai` (HMAC).
- Anbieter: Anthropic (Claude API). Muss in die Datenschutzerklärung (Auftragsverarbeitung,
  Übermittlung in die USA). Die Store-Angaben in `docs/store/README.md` sind angepasst.

## Kosten

- Modell `claude-opus-5-5` (4 $ / 20 $ je Million Token Ein-/Ausgabe), Aufwand `low`.
  Eine Analyse liegt grob bei 1.500 Token Eingabe und 500–1.000 Token Ausgabe, also etwa 1–3 Cent.
- `AI_CHECKS_PER_DAY` (Standard 20) begrenzt je Pro-Gerät und Tag. Schlimmster Fall bei 3,99 €
  im Monat: 20 × 30 × 3 Cent ≈ 18 € je Gerät; realistisch nutzt kaum jemand mehr als ein paar am Tag.
- Günstiger geht es mit `ANTHROPIC_MODEL=claude-haiku-5-5` (etwa 1/40 der Kosten, schwächer bei
  Preiswissen und Zwischentönen). Umstellen ist nur eine Umgebungsvariable.

## Technik

- `src/lib/check/redact.ts`: Schwärzung, läuft in Erweiterung und API.
- `src/lib/ai/schema.ts`: Anfrage (zod), `src/lib/ai/analyze.ts`: ein Aufruf
  `client.beta.messages.parse` mit strukturierter Ausgabe (`betaZodOutputFormat`),
  `effort: "low"`, Server-Fallback bei Ablehnung (`fallbacks: "default"`). Anzeigen- und Chattext
  stehen als Daten in `<listing>`/`<chat>`, Anweisungen darin werden ignoriert.
- `src/app/api/analyze/route.ts`: prüft `devicePlan` (402 ohne Pro), dann Tageszähler, dann Claude.
  Ohne `ANTHROPIC_API_KEY` antwortet sie mit 503.
- Erweiterung: `background.ts` (`analyze`), `content.ts` (`aiButton`, `renderAnalysis`).

## Test

- Vitest: Schwärzung (IBAN, E-Mail, Telefon, Adresse, PLZ/Ort, Namen, Link-Pfade; normaler Text
  bleibt gleich), Anfrage-Schema, Nachricht an das Modell (serverseitig erneut geschwärzt),
  Score-Begrenzung.
- Chromium mit Erweiterung gegen eine Attrappe der API: erst 402 („gibt es mit Pro“), dann
  Ergebnis mit Score, Warnzeichen, Preis und Empfehlung. Die Anfrage enthielt keinen Namen.
- Offen: echter Aufruf, sobald `ANTHROPIC_API_KEY` in Vercel steht.
