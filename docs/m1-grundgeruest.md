# M1 · Grundgerüst

## So sieht es aus

Auf jeder Anzeige unter `kleinanzeigen.de/s-anzeige/…` erscheint unter Titel und Preis
der Button **„Anzeige auf Betrug prüfen“**. Ein Klick zeigt eine Ampel
(keine Hinweise / Vorsicht / hohes Risiko), die Gründe, die Fundstellen von Foto und
Text und wie viele kostenlose Prüfungen heute noch übrig sind.

![Ergebnis-Panel](m1-panel.png)

## Technik

- **Erweiterung** liest Titel, Preis, Beschreibung, Bilder, Verkäufer („Aktiv seit“,
  gewerblich) und „Nur Versand“ aus. Selektoren mit Open-Graph-Fallback.
  Der Service Worker hält eine zufällige Geräte-ID und ruft die API auf.
- **API** `POST /api/check` prüft die Eingabe (zod, Bilder nur von `img.kleinanzeigen.de`),
  zählt das Tageslimit und führt dann parallel aus:
  - Rückwärts-Bildersuche des Hauptbilds (SerpApi, Google Lens)
  - exakte Suche nach dem markantesten Satz der Beschreibung (SerpApi, Google)
  - Textmuster: PayPal Freunde, WhatsApp/Telefon/E-Mail, Vorkasse, Gutscheinkarten/Krypto,
    externe Links, Zeitdruck, „im Ausland“, neues Konto bei Preis ab 200 €, nur Versand
  Die Anzeige selbst wird aus den Treffern gefiltert; Shop-Fotos zählen stärker.
  Gewichte summiert: ab 25 Vorsicht, ab 50 hohes Risiko.
- **Datenbank** (Migration 0001): nur `check_usage(device_hash, day, count)`; die Funktion
  `consume_check` zählt atomar, verweigert über dem Limit und löscht alles älter als gestern.
  Nur `service_role` darf sie aufrufen.
- Ohne `SERPAPI_API_KEY` läuft die Prüfung nur mit den Textmustern; ohne Supabase
  (nur lokal) zählt das Limit im Speicher. In Produktion ohne Supabase: 503.

## Test

- `npm run gate`: 17 Vitest-Tests (Muster, Treffer-Filter, Satzwahl, Bewertung,
  Provider-Ausfall, Auslesen einer Beispielseite, Limit).
- `npm run test:sql`: Invarianten I1–I6 für `consume_check`.
- Ende-zu-Ende mit Chromium: Erweiterung geladen, Beispielanzeige geöffnet, Button
  geklickt → Panel wie im Bild, viertes Prüfen am selben Tag → Limit-Hinweis.

## Offen (nächste Pakete)

1. Vercel- und Supabase-Projekt anlegen, SerpApi-Schlüssel, erste echte Anzeigen testen
   und Gewichte nachjustieren.
2. KI-Analyse der Beschreibung (Claude) als Pro-Funktion.
3. Konto + Pro-Abo (Stripe) mit höherem Limit; Muster aus WMIT (guest/trial/pro).
4. Chrome Web Store: Icons, Datenschutzerklärung, Store-Texte.
5. Vinted und Willhaben.
