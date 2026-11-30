# M6 – Link-Prüfung über Google Web Risk

## So sieht es aus

- **Anzeige:** Enthält die Beschreibung externe Links, fragt die Prüfung Google Web Risk
  (die kommerzielle Safe-Browsing-API). Ist ein Link als Phishing, Schadsoftware oder
  unerwünschte Software bekannt, erscheint „Google Safe Browsing führt den Link zu
  *host* als gefährlich …“ (50 Punkte, also sofort „hohes Risiko“).
- **Chat:** Hat der markierte Chat externe Links, zeigt die Box „N Link(s) bei Google Safe
  Browsing prüfen“. Erst dieser Klick sendet die Links. Ergebnis: gefährliche Hosts oder
  „Google kennt keinen der Links als gefährlich. Das heißt nicht, dass sie sicher sind.“
- Ohne `WEB_RISK_API_KEY` wird die Prüfung bei Anzeigen übersprungen, bei Chats meldet sie
  „gerade nicht verfügbar“. Sonst ändert sich nichts.

## Technik

- `src/lib/check/webrisk.ts`: `normalizeLink` (nur `scheme://host/path`, ohne Query und
  Fragment, ohne kleinanzeigen.de, nur http/https), `extractLinks` (höchstens 5),
  `checkLinks` (`GET webrisk.googleapis.com/v1/uris:search`, 5 s Timeout, parallel),
  `linkFindings` (Hinweis `dangerous_link` mit dem ersten Host).
- `run-check.ts`: läuft parallel zu Bild- und Textsuche, `providers.linkCheck`.
- `POST /api/links` `{deviceId, urls[]}`: normalisiert erneut, eigener Tageszähler
  `<device>:links` (`LINK_CHECKS_PER_DAY`, Standard 30), kostenlos, kein Konto nötig.
- Erweiterung: Nachricht `links` an den Service Worker, Knopf in der Chat-Box.
- Kosten: Web Risk `uris.search` hat ein Gratiskontingent (laut Google 100.000 Abfragen
  im Monat), danach kostenpflichtig. Budget-Alarm im Google-Cloud-Projekt setzen.
- Datenschutz: Google bekommt nur Host und Pfad. Die Datenschutzerklärung nennt Google
  Web Risk als Empfänger.

## Einrichtung

Google-Cloud-Projekt „anzeigenlupe“ → Abrechnung verknüpfen → „Web Risk API“ aktivieren →
API-Schlüssel anlegen, auf die Web Risk API beschränken → in Vercel als `WEB_RISK_API_KEY`
(Production) eintragen und neu deployen.

## Test

- Vitest: `webrisk.test.ts` (Normalisieren, Doppelte, Obergrenze, Look-alike-Hosts wie
  `kleinanzeigen.de.evil.top`, nur normalisierte URL geht raus, Fehler der API) und in
  `check.test.ts` ein Fall, in dem ein gefährlicher Link zum Hinweis wird.
- Live: Google stellt Testseiten bereit, z. B.
  `https://testsafebrowsing.appspot.com/s/phishing.html`. Diese URL in einen Chat-Text
  kopieren, markieren, „Links prüfen“ → Hinweis mit `testsafebrowsing.appspot.com`.
