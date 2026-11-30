# M15 – eBay

## So sieht es aus

Auf Artikelseiten von ebay.de und ebay.at (`/itm/<Nummer>`) erscheint der Knopf „Anzeige auf
Betrug prüfen“ unter dem Titel, wie auf den anderen Plattformen. Gelesen wird nur, was die Seite
im Browser zeigt: Titel, Untertitel, Preis, Fotos (`i.ebayimg.com`), Verkäufername, Bewertungszahl,
„Mitglied seit“, Standort, privat oder gewerblich und die Artikelbeschreibung.

eBay-eigene Hinweise (nur bei `platform = ebay`):

| Hinweis | Gewicht | Wann |
|---|---|---|
| Zahlung/Kontakt außerhalb von eBay | 30 | „nicht über eBay bezahlen“, „vor dem Kauf per E-Mail melden“, „per Überweisung“, „direkt überweisen“, „Bezahlung per PayPal“ |
| Zeichen für ein gekapertes Konto | 25 (gewerblich 15) | ab 50 Bewertungen, teuer (ab 200 €) und Standort im Ausland oder ein Zahlungs-/Kontakttrick |
| Artikelstandort im Ausland | 10 | privat, teuer, Land nicht Deutschland/Österreich/Schweiz |
| Kaum Bewertungen | 15 | privat, teuer, weniger als 3 Bewertungen |
| Preis weit unter Marktpreis | 25 | privat, teuer, Preis unter 40 % des Medians aus mindestens 3 Google-Shopping-Angeboten |
| eBay-Käuferschutz | −10 | kein Zahlungs-/Kontakttrick und nicht „nur Abholung + bar“ |

Händler werden milder bewertet: E-Mail und Telefon im Text zählen nur 5 (Impressumspflicht),
Ausland und wenige Bewertungen zählen nicht, kein Preisvergleich. Alle bisherigen Prüfungen
(Bildersuche, Textabgleich, Muster, Links) laufen wie auf den anderen Plattformen.

Grenze: Dass ein Konto plötzlich eine ganz andere Warenkategorie verkauft, sieht man nur im
Verkäuferprofil, nicht auf der Artikelseite. Der Hinweis zum gekaperten Konto sagt deshalb, dass
man das Profil ansehen soll.

## Technik

- `platforms.ts`: Plattform `ebay`, Hosts `ebay.de`/`ebay.at`, Bilder nur von `i.ebayimg.com`.
- `extension/src/extract.ts`: `extractEbay` (Layouts 2024/2025, Open Graph als Rückfall),
  `parseRatingCount`, „Mitglied seit Mai 2013“ in `parseActiveSince`, „EUR 289,00“ in `parsePrice`.
  Privat/gewerblich aus „Privatverkäufer“ bzw. „Rechtliche Informationen des Verkäufers“.
- Beschreibung: eBay lädt sie in `iframe#desc_ifr` von `itm.ebaydesc.com`. Das Content Script
  `ebay-desc.ts` läuft dort (`all_frames`) und antwortet per `postMessage` mit dem sichtbaren
  Text, nur an `https://www.ebay.de|at` und nur mit der passenden Nonce. Kommt in 1,5 s keine
  Antwort, prüft die Erweiterung mit Untertitel und Artikelmerkmalen.
- Snapshot: optional `seller.ratingCount` (Erweiterung 0.7.0).
- `heuristics.ts`: `ebayFindings`, `locationCountry`. `price.ts` + `providers.marketPrices`
  (SerpApi `google_shopping`, nur Titelwörter): eine zusätzliche bezahlte Suche, nur für private
  eBay-Verkäufer ab 200 €. `providers.priceCheck` meldet den Status.
- `matches.ts`: eBay-Artikel-URLs zählen als Inserat, der eigene Artikel fällt über die Nummer raus.

## Test

- Vitest: `extension/test/platforms.test.ts` (eBay-Seite auslesen, gewerblich, Parser),
  `src/lib/check/check.test.ts` (Käuferschutz, gekapertes Konto, Ausland, wenige Bewertungen,
  Händler milder, Regeln nur auf eBay, Preisvergleich nur wenn nötig, eBay-URLs als Treffer).
- Chromium mit geladener Erweiterung gegen nachgebaute eBay-Seite samt Beschreibungs-Frame:
  Die Beschreibung aus dem Frame kommt im Snapshot an.
- Von Hand: echte eBay-Artikelseite öffnen, prüfen. Selektoren Stand 30.11.2026; ändert eBay das
  Layout, greifen Open-Graph-Titel und -Foto weiter.
