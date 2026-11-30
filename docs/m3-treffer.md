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

## Nachtrag M3b: Händler und Google-Weiterleitungen

Live-Test nach M3 (30.11.2026) mit echten Anzeigen: Ein Display-Händler und ein
Fahrradhändler landeten auf „hoch“, weil ihre Fotos und Texte auf ihrer eigenen
Webseite und Facebook-Seite stehen. Außerdem liefert Google Lens oft nur
Weiterleitungslinks (`google.com/goto?url=…`), deren Ziel man nicht lesen kann.

- Gewerbliche Anbieter: „Bild/Text auch woanders gefunden“ zählt nur noch 5 Punkte
  (Hinweis statt Alarm). Ein Foto aus einem großen Shop zählt weiter voll.
- Shop- und Ankaufseiten werden zusätzlich am Feld `source` erkannt („Amazon.de“, „Rebuy“).

## Nachtrag M5a: weitere Maschen (30.11.2026)

- Neu `courier_story` (20 Punkte): „mein Kurier/Spedition holt ab/bringt das Geld“.
- `off_platform_payment` erkennt jetzt auch Steam-, iTunes-, Xbox- und PlayStation-Guthaben.
- Test: `npm run gate`, 24 Tests grün (normaler DHL-Versand löst nichts aus).
