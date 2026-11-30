# M3: Bessere Treffer (weniger Fehlalarme)

## So sieht es aus

Normale Anzeigen werden nicht mehr als „hohes Risiko“ markiert, nur weil es das
Produkt auch woanders gibt. Als Treffer zählt jetzt nur noch:

- **Bild:** genau dasselbe Foto auf einer anderen Seite (Google Lens „exact matches“),
  nicht mehr ähnlich aussehende Produkte.
- **Text:** eine Seite, deren Textauszug mindestens 5 aufeinanderfolgende Wörter des
  gesuchten Satzes enthält. Ankauf-, Refurbished-, Shop- und Preisvergleichsseiten
  (rebuy, tm24, Amazon, eBay, idealo …) sowie Kleinanzeigen-Suchseiten zählen nie.

## Technik

- `providers.ts`: `google_lens` mit `type=exact_matches`; Snippets der Google-Ergebnisse
  werden mitgelesen.
- `matches.ts`: `verifiedTextHits` (Host-Filter + `sharesPhrase`), `relevantImageHits`
  (keine Kleinanzeigen-Such-/Kategorieseiten).
- `run-check.ts`: Snippets werden nach der Prüfung entfernt und nicht an die Erweiterung
  zurückgegeben.

## Test

- `npm run gate`: 20 Tests grün (neue Fälle für Snippet-Abgleich und Filter).
- Live-Vergleich mit echten Kleinanzeigen-Anzeigen (iPhone 15 Pro, Rennrad) vor der
  Änderung: unauffällige Anzeigen landeten wegen ähnlicher Fotos und Artikeln über
  „kein Netzteil im Lieferumfang“ auf „hoch“. Nach dem Merge wird derselbe Test wiederholt.
