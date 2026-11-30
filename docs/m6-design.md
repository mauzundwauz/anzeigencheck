# M6 – Webseite nach Thomas' Entwürfen

**Runde 2 (30.11.2026):** Thomas fand Runde 1 zu weit weg vom Entwurf. Jetzt: Schriften wie im
Entwurf (Montserrat Überschriften, Nunito Sans Text), Maße aus dem 1024-px-Entwurf übernommen und
auf breiten Bildschirmen per `zoom` mitskaliert (`globals.css`), Illustrationen (Laptop, Schild,
iPhone, Handy, Chat-Blase, Schritt-Grafiken) direkt aus den Entwürfen ausgeschnitten
(`public/design/*.webp`), Logo als SVG nachgebaut. Neu nach den lila Ansichten: `/about`,
`/help` (Suche + Kategorien), `/contact` (Formular öffnet das Mailprogramm, kein Backend).
Startseiten-Eingabefeld „Anzeigentext einfügen“ gibt den Text per `sessionStorage` an `/check`.
Vergleich Entwurf/Umsetzung: Screenshots in der Projektablage `webseite/design-v2/`.

## So sieht es aus

- Startseite `/de`: dunkelgrüner Hero mit Laptop, Ergebniskarte und Schild; „So hilft dir
  Anzeigenlupe“ (5 Kacheln); 3-Schritte-Band; Beispielergebnis mit Risiko-Tacho; „Was wird
  geprüft?“; „Ehrlich gebaut“; Preise; FAQ mit Kontaktkarte; dunkles Abschlussbanner.
- `/de/check` (Anzeige prüfen): Anzeigentext oder Chat-Nachricht einfügen und prüfen; Reiter
  „Ganze Anzeige prüfen“ erklärt die Erweiterung. Beispielergebnis, Schritte, Tipps.
- `/de/how-it-works` (So funktioniert's): Hero, 3 Schrittkarten mit Grafiken, „Was wird
  geprüft?“, Plattformen (Kleinanzeigen verfügbar, Vinted/willhaben geplant), Banner.
- Neues Logo (Lupe mit grünem Haken), Kopfzeile mit Pill-Navigation und Menü auf dem Handy,
  dunkelgrüne Fußzeile mit DE/EN.

Screenshots: `docs/m6-start.png`, `docs/m6-pruefen.png`, `docs/m6-so-funktionierts.png`, `docs/m6-ueber-hilfe-kontakt.png`.

Bewusste Abweichungen vom Entwurf:

- **Kein Feld „Link zur Anzeige einfügen“.** Dafür müsste unser Server Anzeigen von
  kleinanzeigen.de abrufen; das verbieten die Nutzungsbedingungen. Stattdessen: Erweiterung
  als Haupt-Knopf und eine Textprüfung, die nur im Browser läuft.
- **Keine Nutzerstimmen, Sterne oder Nutzerzahlen.** Es gibt noch keine echten; erfundene
  wären irreführend (UWG). An ihrer Stelle steht „Ehrlich gebaut“.
- Vinted, willhaben nur als „geplant“; eBay/Facebook nicht genannt. „Ratgeber“,
  Newsletter (bräuchte Double-Opt-in und Speicherung), Social-Icons und Teamfotos fehlen,
  bis es echte Inhalte dafür gibt. Footer-Spalte zeigt stattdessen die Erweiterung.
- Der Tacho zeigt den echten Risikowert 0–100 (Farbgrenzen = `MEDIUM_FROM`/`HIGH_FROM`),
  keine Prozent-Wahrscheinlichkeit.

## Technik

- Farben als Tokens in `src/app/globals.css` (`--hero`, `--hero-2`, `--accent`, `.bg-hero-glow`, `.card`).
- Grafiken in HTML/SVG, keine Bilddateien: `components/site/illustrations.tsx` (Schild,
  Unterstrich, Tacho), `example-result.tsx` (Laptop, Handy, Beispielergebnis).
- Textprüfung `app/[locale]/check/text-check.tsx`: `evaluateChat` (Chat- und Anzeigenregeln)
  im Browser; der Text wird nicht gesendet, keine API-Kosten. Texte der Funde unter
  `findings.*` (aus `extension/_locales`).
- Kontakt: `NEXT_PUBLIC_CONTACT_EMAIL`; leer = Verweis aufs Impressum.

## Test

- `npm run gate`, `npm run build`.
- `/de/check`: Text mit „PayPal Freunde und Familie … Vorkasse … WhatsApp“ einfügen →
  „Hohes Betrugsrisiko“, 3 Funde, Tacho im roten Bereich. Netzwerk-Tab: keine Anfrage.
- 390 px Breite: kein waagrechtes Scrollen, Menü über ☰.
