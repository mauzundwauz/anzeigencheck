# Chrome Web Store: Eintrag für Anzeigenlupe

> Name entschieden am 30.11.2026: **Anzeigenlupe**, Domain **anzeigenlupe.de**.
> Der Name steht in der Erweiterung nur in `extension/build.mjs` (überschreibbar mit `PRODUCT_NAME`);
> Bilder neu: `npm run ext:build && node scripts/store/assets.mjs`.
> „Kleinanzeigen“ darf nicht in den Namen.
>
> **Vor dem Hochladen:** anzeigenlupe.de muss mit dem Vercel-Projekt verbunden sein. Das Store-Paket
> (`npm run ext:zip`) spricht `https://anzeigenlupe.de` an, und die Prüfer testen die Erweiterung live.

Alles, was beim Anlegen im [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
abgefragt wird. Das Paket baut `npm run ext:zip` (→ `extension/anzeigenlupe-<version>.zip`).

## Vorher klären

- **Entwicklerkonto:** einmalig 5 US-$, auf P² Ventures UG (Anbietername, Adresse, E-Mail).
- **Datenschutzerklärung:** `https://anzeigenlupe.de/de/privacy` (en: `/en/privacy`), Impressum `/de/imprint`. Live mit dem Webseiten-PR.
- **Plattformen nur beschreibend:** Kleinanzeigen, willhaben, markt.de, Vinted und eBay nie im Namen, nur im
  Text („funktioniert auf …“) mit dem Hinweis „unabhängig, gehört zu keiner dieser Plattformen“.

## Grunddaten

| Feld | Wert |
|---|---|
| Kategorie | Shopping (alternativ: Tools) |
| Sprachen | Deutsch (Standard), Englisch |
| Symbol | `extension/icons/icon-128.png` |
| Kleine Werbekachel 440×280 | `docs/store/promo-de-440x280.png` / `promo-en-440x280.png` |
| Große Werbekachel 1400×560 (optional) | `docs/store/marquee-de-1400x560.png` / `marquee-en-1400x560.png` |
| Screenshots 1280×800 | `docs/store/screenshots/de-*.png` / `en-*.png` |

## Texte Deutsch

**Name:** Anzeigenlupe – Betrugsprüfung für Inserate

**Kurzbeschreibung (max. 132 Zeichen):**
Prüft Inserate auf Kleinanzeigen, willhaben, markt.de, Vinted und eBay per Klick: Bildersuche, Text, Betrugsmuster.

**Beschreibung:**

Schon mal fast auf eine Fake-Anzeige reingefallen? Anzeigenlupe prüft ein Inserat auf
Kleinanzeigen, willhaben, markt.de, Vinted oder eBay mit einem Klick und zeigt dir, was verdächtig ist.

So funktioniert's
• Öffne eine Anzeige und klick auf „Anzeige auf Betrug prüfen“.
• Nach wenigen Sekunden siehst du: keine Hinweise, Vorsicht oder hohes Betrugsrisiko – mit Begründung.

Was geprüft wird
• Bildersuche: Taucht genau dasselbe Foto in einem Online-Shop oder einer anderen Anzeige auf?
• Textabgleich: Wurde der Anzeigentext von woanders kopiert?
• Typische Maschen: PayPal „Freunde und Familie“, Vorkasse, WhatsApp statt Chat, Links,
  „bin gerade im Ausland“, ganz neues Konto bei teurer Ware und mehr.
• Chat-Prüfung: Nachrichten markieren, Rechtsklick, prüfen. Erkennt falsche „Geld erhalten“-Links,
  Fragen nach Kartendaten oder SMS-Codes, Ausweisfotos, Kurier- und Überzahlungs-Maschen.
  Läuft direkt in deinem Browser.
• Fake-Shop-Warnung: Klick auf das Lupen-Symbol in einem Online-Shop zeigt, ob der Shop auf einer
  öffentlichen Fake-Shop-Liste steht. Auf Wunsch warnt Anzeigenlupe automatisch, sobald du einen
  gelisteten Shop öffnest. Der Abgleich läuft in deinem Browser.
• Link-Prüfung: Links in Anzeige oder Chat werden mit Google Safe Browsing (Web Risk) abgeglichen,
  bekannte Phishing- und Schadseiten werden gemeldet.

Kostenlos und Pro
• Kostenlos: 5 Prüfungen pro Tag.
• Pro (4,99 €/Monat): 150 Prüfungen und 30 KI-Analysen von Anzeige oder Chat mit Preis-Einschätzung im Monat.
• KI-Einzelanalyse ohne Abo: 1,99 €.
  Verbindung mit deinem Konto direkt aus der Erweiterung.

Datenschutz
• Wir speichern keine Anzeigen und keine persönlichen Daten. Die Anzeige wird nur für die
  Prüfung verarbeitet und danach verworfen.
• Für das Tageslimit zählen wir pro Gerät mit einer zufälligen ID, gespeichert wird nur ein
  nicht umkehrbarer Hash.
• KI-Analyse (Pro) nur auf deinen Klick: Namen, Telefonnummern, IBAN und Adressen werden vorher in
  deinem Browser entfernt, dann geht der Text an unseren KI-Anbieter und wird bei uns nicht gespeichert.
• Link-Prüfung: Wir fragen Google nur nach Adresse und Pfad eines Links, ohne Parameter. Links aus
  einem Chat nur, wenn du auf „Links prüfen“ klickst.

Hinweis: Das Ergebnis ist eine Einschätzung, kein Urteil. Anzeigenlupe ist ein unabhängiges
Angebot und gehört weder zu Kleinanzeigen noch zu willhaben, markt.de, Vinted oder eBay.

## Texte Englisch

**Name:** Anzeigenlupe – scam check for classified ads

**Short description:**
Checks listings on Kleinanzeigen, willhaben, markt.de, Vinted and eBay in one click: image search, text, scam patterns.

**Description:**

Almost fell for a fake listing? Anzeigenlupe checks a listing on Kleinanzeigen, willhaben, markt.de, Vinted or eBay in one click and
shows you what looks suspicious.

How it works
• Open a listing and click "Check listing for scams".
• After a few seconds you see: no warning signs, caution or high scam risk – with reasons.

What is checked
• Image search: does the exact same photo appear in an online shop or another listing?
• Text match: was the listing text copied from elsewhere?
• Typical tricks: PayPal "Friends and Family", prepayment, WhatsApp instead of the chat, links,
  "I'm abroad right now", brand-new account selling expensive items and more.
• Chat check: mark messages, right-click, check. Spots fake "receive your money" links, requests for
  card details or SMS codes, ID photos, courier and overpayment tricks. Runs right in your browser.
• Fake shop warning: click the magnifier icon in an online shop to see whether the shop is on a
  public fake shop list. If you like, Anzeigenlupe warns you automatically when you open a listed
  shop. The match runs in your browser.
• Link check: links in a listing or chat are matched against Google Safe Browsing (Web Risk);
  known phishing and malware sites are flagged.

Free and Pro
• Free: 5 checks per day.
• Pro (€4.99/month): 150 checks and 30 AI analyses of a listing or chat, including a price estimate, per month.
• Single AI analysis without subscription: €1.99.
  Connect your account right from the extension.

Privacy
• We store no listings and no personal data. A listing is only processed for the check and then discarded.
• For the daily limit we count per device with a random ID; only an irreversible hash is stored.
• Pro AI analysis only on your click: names, phone numbers, IBANs and addresses are removed in your
  browser first, then the text goes to our AI provider and is not stored by us.
• Link check: we only ask Google about a link's address and path, without parameters. Links from a
  chat only when you click "Check links".

Note: the result is an assessment, not a verdict. Anzeigenlupe is independent and not affiliated with Kleinanzeigen, willhaben, markt.de, Vinted or eBay.

## Datenschutz-Angaben im Dashboard („Privacy practices“)

**Einziger Zweck (single purpose):**
Käufer beim Online-Kauf vor Betrug schützen: Inserate auf Kleinanzeigen, willhaben, markt.de, Vinted und eBay
auf Betrugsmerkmale prüfen und vor bekannten Fake-Shops warnen.

**Begründung der Berechtigungen:**

| Berechtigung | Begründung |
|---|---|
| `storage` | Speichert lokal eine zufällige Geräte-ID für das kostenlose Tageslimit und die Verbindung zum Pro-Konto. |
| Host `https://anzeigenlupe.de/*` | Die Erweiterung schickt die geöffnete Anzeige zur Prüfung an unsere API und erhält das Ergebnis. |
| `contextMenus` | Eintrag „Markierten Chat prüfen“ im Rechtsklick-Menü, nur auf den unterstützten Plattformen und nur bei markiertem Text. |
| `activeTab` | Prüft nach Klick auf das Lupen-Symbol, ob der Shop im aktuellen Tab auf der Fake-Shop-Liste steht. |
| `alarms` | Lädt die Fake-Shop-Liste alle 6 Stunden neu. |
| `notifications` | Warnt, wenn ein gelisteter Fake-Shop geöffnet wird (nur wenn der Nutzer die automatische Warnung einschaltet). |
| `tabs` (optional) | Wird erst angefragt, wenn der Nutzer die automatische Warnung einschaltet. Die Adresse des Tabs wird nur lokal mit der Liste abgeglichen und nicht gesendet. |
| Content Script auf `https://www.kleinanzeigen.de/*`, `https://www.willhaben.at/*`, `https://www.markt.de/*`, `https://www.vinted.de/*`, `https://www.vinted.at/*`, `https://www.ebay.de/*`, `https://www.ebay.at/*` | Auf Anzeigenseiten: liest Titel, Preis, Beschreibung, Foto-URL und Verkäuferangaben und zeigt Knopf und Ergebnis an. Auf Nachrichtenseiten: prüft vom Nutzer markierten Chat-Text direkt im Browser; gesendet wird er nur, wenn ein Pro-Nutzer die KI-Analyse startet, und dann ohne Namen, Nummern und Adressen. Links daraus (ohne Parameter) nur auf Klick „Links prüfen“. |
| Content Script auf `https://itm.ebaydesc.com/*`, `https://vi.vipr.ebaydesc.com/*` (in Frames) | eBay zeigt die Artikelbeschreibung in einem eingebetteten Frame auf diesem Host. Das Skript gibt deren sichtbaren Text nur auf Anfrage der eBay-Artikelseite an die Erweiterung zurück, damit sie mitgeprüft wird. |

**Remote Code:** Nein. Der gesamte Code ist im Paket enthalten.

**Datennutzung (Häkchen):**
- Websiteinhalte: **ja** (Inhalt der geöffneten Anzeige, nur zur Prüfung, nicht gespeichert).
- Kommunikation: **ja** (nur Pro, nur auf Klick: markierter Chat-Text für die KI-Analyse, vorher
  im Browser geschwärzt, nicht gespeichert; Links aus dem Chat ohne Parameter für die Link-Prüfung,
  nur auf Klick).
- Alles andere (personenbezogene Daten, Gesundheit, Finanzen, Standort, Verlauf, Nutzeraktivität,
  Authentifizierung): **nein**.
- Bestätigen: kein Verkauf an Dritte, keine Nutzung außerhalb des Zwecks, keine Bonitätsprüfung.

## Testanleitung für die Prüfer (optional)

Eine beliebige Anzeige auf https://www.kleinanzeigen.de (oder willhaben.at, markt.de, vinted.de) öffnen und unter dem Titel auf
„Anzeige auf Betrug prüfen“ klicken. Ohne Konto sind 5 Prüfungen pro Tag frei.
Fake-Shop-Warnung: einen beliebigen Online-Shop öffnen und auf das Lupen-Symbol in der Symbolleiste klicken.

## Hochladen Schritt für Schritt

1. Paket bauen: `npm run ext:zip` → `extension/anzeigenlupe-<version>.zip` (spricht `https://anzeigenlupe.de` an).
2. [Developer Dashboard](https://chrome.google.com/webstore/devconsole) → **Neues Element** → ZIP hochladen.
3. **Store-Eintrag:** Texte oben (Deutsch), dann unter Sprachen Englisch hinzufügen; Symbol, Werbekachel und
   Screenshots aus `docs/store/`; Kategorie, Website `https://anzeigenlupe.de`, Support-Adresse.
4. **Datenschutz:** Einziger Zweck, Begründungen, Remote Code, Datennutzung wie oben; Datenschutz-URL
   `https://anzeigenlupe.de/de/privacy`.
5. **Vertrieb:** Öffentlich, alle Länder (oder nur DE/AT/CH), kostenlos.
6. **Zur Überprüfung einreichen.** Prüfung dauert meist 1–3 Werktage, bei vielen Berechtigungen auch länger.
7. Nach der Freigabe den Store-Link in Vercel als `NEXT_PUBLIC_CHROME_STORE_URL` (Production) eintragen und neu
   deployen; dann zeigt die Webseite den Installieren-Knopf.
