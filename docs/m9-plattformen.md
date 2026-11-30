# M9 – willhaben, markt.de und Vinted

## So sieht es aus

Der Knopf „Anzeige auf Betrug prüfen“ erscheint jetzt auch auf Anzeigenseiten von
willhaben.at, markt.de und Vinted (vinted.de, vinted.at), jeweils unter dem Titel.
Geprüft wird wie bei Kleinanzeigen: Bildersuche, Textabgleich, typische Maschen,
Link-Prüfung und (Pro) KI-Analyse. Die Chat-Prüfung per Rechtsklick auf markierten
Text geht auf allen fünf Seiten; der Knopf über dem Chat gibt es auf Kleinanzeigen
(`/m-nachrichten`) und Vinted (`/inbox`).

Die Erweiterung liest weiterhin nur, was der Nutzer im Browser sieht. Es gibt keinen
serverseitigen Abruf der Plattformen.

Nicht eingebaut: **Facebook Marketplace**. Nur mit Login sichtbar, Klassennamen sind
verschleiert und wechseln, Bild-URLs sind signiert und laufen ab (die Bildersuche
bräuchte sie aber öffentlich). Markierten Text dort zu prüfen wäre später über
`activeTab` möglich. Paket-SMS, WhatsApp und PayPal-Mails laufen über die Textprüfung
auf der Webseite.

## Technik

- `src/lib/check/platforms.ts`: je Plattform Anzeigen-Hosts und Bild-Host
  (`img.kleinanzeigen.de`, `cache.willhaben.at`, `imagecache.markt.de`,
  `images*.vinted.net`), dazu `OWN_HOSTS` für Link-Prüfung und Phishing-Regel.
- `schema.ts`: `platform` ist Pflicht im Snapshot; URL und Bilder müssen zur Plattform
  passen (die API nimmt weiter nur Bilder der Plattform an, kein freies Suchkontingent).
  `adId` jetzt `[0-9a-z]{6,14}` (markt.de hat Hex-IDs).
- `heuristics.ts`: Phishing-Regel kennt alle eigenen Hosts und prüft das Host-Ende,
  `kleinanzeigen.de.evil.top` zählt jetzt als fremder Link.
- `extension/src/extract.ts`: `listingPlatform(url)` und je Plattform ein Extractor
  (willhaben über `data-testid`, markt.de über `clsy-c-*`, Vinted über `data-testid`
  mit `og:description` als Rückfall, weil die Beschreibung spät nachlädt).
- `content.ts`: Knopf je Plattform verankert; bei SPAs (Vinted) wird bis 20 s pro URL
  nachgesehen und bei URL-Wechsel neu eingehängt.
- Manifest 0.5.0: Content Script und Kontextmenü auf den fünf Hosts. Texte neutral
  („gehört nicht zu den Plattformen“). KI-Prompt nennt alle vier Plattformen, Preise
  für Deutschland oder Österreich.
- Selektoren nach Stand der Seiten vom 30.11.2026. Ändert eine Plattform ihr HTML,
  fehlt der Knopf dort, bis die Selektoren nachgezogen sind.

## Test

- Vitest `extension/test/platforms.test.ts`: Erkennung der Anzeigen-URLs, Extractor je
  Plattform an nachgebauten Seiten, Schema lehnt fremde Bild-Hosts und vertauschte
  Plattformen ab, Preis- und Datumsformate („€ 1.500,-“, „Mitglied seit 03/2019“).
- `webrisk.test.ts`, `check.test.ts`: eigene Hosts zählen nicht als Link, Look-alikes schon.
- Playwright mit nachgebauten Seiten: Knopf und Ergebnis auf willhaben, markt.de und
  Vinted, die API bekommt jeweils einen gültigen Snapshot.
- Von Hand nach dem Laden der 0.5.0: je eine echte Anzeige auf willhaben, markt.de und
  Vinted öffnen und prüfen.
