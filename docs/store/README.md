# Chrome Web Store: Eintrag für Anzeigencheck

Alles, was beim Anlegen im [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
abgefragt wird. Das Paket baut `npm run ext:zip` (→ `extension/anzeigencheck-<version>.zip`).

## Vorher klären

- **Entwicklerkonto:** einmalig 5 US-$, auf P² Ventures UG (Anbietername, Adresse, E-Mail).
- **Datenschutzerklärung:** Pflicht-URL. Kommt aus dem Webseiten-Thread (`/de/datenschutz`).
- **Name mit „Kleinanzeigen“:** beschreibende Nennung („für Kleinanzeigen“) ist üblich, der
  Hinweis „gehört nicht zu Kleinanzeigen“ steht im Panel und unten in der Beschreibung. Falls
  Google das als Markenproblem wertet: Name auf „Anzeigencheck – Betrugsprüfung für Online-Inserate“ ändern.

## Grunddaten

| Feld | Wert |
|---|---|
| Kategorie | Shopping (alternativ: Tools) |
| Sprachen | Deutsch (Standard), Englisch |
| Symbol | `extension/icons/icon-128.png` |
| Kleine Werbekachel 440×280 | `docs/store/promo-de-440x280.png` / `promo-en-440x280.png` |
| Screenshots 1280×800 | `docs/store/screenshots/de-*.png` / `en-*.png` |

## Texte Deutsch

**Name:** Anzeigencheck – Betrugsprüfung für Kleinanzeigen

**Kurzbeschreibung (max. 132 Zeichen):**
Prüft eine Kleinanzeige mit einem Klick: Bildersuche, Textabgleich und typische Betrugsmuster.

**Beschreibung:**

Schon mal fast auf eine Fake-Anzeige reingefallen? Anzeigencheck prüft ein Inserat auf
Kleinanzeigen mit einem Klick und zeigt dir, was verdächtig ist.

So funktioniert's
• Öffne eine Anzeige und klick auf „Anzeige auf Betrug prüfen“.
• Nach wenigen Sekunden siehst du: keine Hinweise, Vorsicht oder hohes Betrugsrisiko – mit Begründung.

Was geprüft wird
• Bildersuche: Taucht genau dasselbe Foto in einem Online-Shop oder einer anderen Anzeige auf?
• Textabgleich: Wurde der Anzeigentext von woanders kopiert?
• Typische Maschen: PayPal „Freunde und Familie“, Vorkasse, WhatsApp statt Chat, Links,
  „bin gerade im Ausland“, ganz neues Konto bei teurer Ware und mehr.

Kostenlos und Pro
• Kostenlos: 3 Prüfungen pro Tag.
• Pro: unbegrenzt prüfen (fair use). Verbindung mit deinem Konto direkt aus der Erweiterung.

Datenschutz
• Wir speichern keine Anzeigen und keine persönlichen Daten. Die Anzeige wird nur für die
  Prüfung verarbeitet und danach verworfen.
• Für das Tageslimit zählen wir pro Gerät mit einer zufälligen ID, gespeichert wird nur ein
  nicht umkehrbarer Hash.

Hinweis: Das Ergebnis ist eine Einschätzung, kein Urteil. Anzeigencheck ist ein unabhängiges
Angebot und gehört nicht zu Kleinanzeigen.

## Texte Englisch

**Name:** Anzeigencheck – scam check for Kleinanzeigen

**Short description:**
Checks a Kleinanzeigen listing in one click: reverse image search, text match and typical scam patterns.

**Description:**

Almost fell for a fake listing? Anzeigencheck checks a listing on Kleinanzeigen in one click and
shows you what looks suspicious.

How it works
• Open a listing and click "Check listing for scams".
• After a few seconds you see: no warning signs, caution or high scam risk – with reasons.

What is checked
• Image search: does the exact same photo appear in an online shop or another listing?
• Text match: was the listing text copied from elsewhere?
• Typical tricks: PayPal "Friends and Family", prepayment, WhatsApp instead of the chat, links,
  "I'm abroad right now", brand-new account selling expensive items and more.

Free and Pro
• Free: 3 checks per day.
• Pro: unlimited checks (fair use). Connect your account right from the extension.

Privacy
• We store no listings and no personal data. A listing is only processed for the check and then discarded.
• For the daily limit we count per device with a random ID; only an irreversible hash is stored.

Note: the result is an assessment, not a verdict. Anzeigencheck is independent and not affiliated with Kleinanzeigen.

## Datenschutz-Angaben im Dashboard („Privacy practices“)

**Einziger Zweck (single purpose):**
Kleinanzeigen-Inserate auf Betrugsmerkmale prüfen und das Ergebnis auf der Anzeigenseite anzeigen.

**Begründung der Berechtigungen:**

| Berechtigung | Begründung |
|---|---|
| `storage` | Speichert lokal eine zufällige Geräte-ID für das kostenlose Tageslimit und die Verbindung zum Pro-Konto. |
| Host `https://anzeigencheck.vercel.app/*` | Die Erweiterung schickt die geöffnete Anzeige zur Prüfung an unsere API und erhält das Ergebnis. |
| Content Script auf `https://www.kleinanzeigen.de/s-anzeige/*` | Liest Titel, Preis, Beschreibung, Foto-URL und Verkäuferangaben der geöffneten Anzeige und zeigt Knopf und Ergebnis an. Läuft nur auf Anzeigenseiten. |

**Remote Code:** Nein. Der gesamte Code ist im Paket enthalten.

**Datennutzung (Häkchen):**
- Websiteinhalte: **ja** (Inhalt der geöffneten Anzeige, nur zur Prüfung, nicht gespeichert).
- Alles andere (personenbezogene Daten, Gesundheit, Finanzen, Standort, Verlauf, Nutzeraktivität,
  Authentifizierung, Kommunikation): **nein**.
- Bestätigen: kein Verkauf an Dritte, keine Nutzung außerhalb des Zwecks, keine Bonitätsprüfung.

## Testanleitung für die Prüfer (optional)

Eine beliebige Anzeige auf https://www.kleinanzeigen.de öffnen und unter dem Titel auf
„Anzeige auf Betrug prüfen“ klicken. Ohne Konto sind 3 Prüfungen pro Tag frei.
