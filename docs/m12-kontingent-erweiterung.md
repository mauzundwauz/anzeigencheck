# M12 – Erweiterung zeigt die neuen Kontingente

Gegenstück zu M11 (Preise und Kontingente, API und Webseite). Erweiterung 0.6.0.

## So sieht es aus

- **Free:** wie bisher „Heute noch X von 5 kostenlosen Prüfungen“ (die Zahl kommt vom Server).
- **Pro:** unter dem Ergebnis „Pro: 150 Prüfungen und 30 KI-Analysen im Monat“ und
  „Diesen Monat noch X von 150 Prüfungen“.
- **Monatskontingent leer (Pro):** „Dein Monatskontingent von 150 Prüfungen ist aufgebraucht.
  Am 1. gibt es ein neues.“ mit Link „KI-Einzelanalyse für 1,99 € kaufen“ statt „Pro holen“.
- **KI ohne Pro (402):** „Pro holen oder mit Konto verbinden“ und zusätzlich
  „KI-Einzelanalyse für 1,99 € kaufen“ mit dem Hinweis, dass sie für verbundene Geräte gilt.
- **KI-Monatskontingent leer:** eigener Text, ebenfalls mit Einzelanalyse-Link.
- Nach einer KI-Analyse: „Diesen Monat noch X von 30 KI-Analysen“ bzw. „Noch X gekaufte Einzelanalysen“.

## Technik

- `background.ts`: 429-Antworten liefern `period` („day“, ältere API ohne Feld = „day“) an
  die Seite weiter; `AiUsage` für die neue `usage` von `/api/analyze`. Neue Nachricht
  `{ type: "credit" }` öffnet `/<locale>/account#einzelanalyse` (`creditUrl` in `connect.ts`,
  ohne Geräte-ID).
- `content.ts`: Texte je `usage.period`, `creditLink` bei 402 und leerem Monatskontingent.
- `types.ts`: `usage.period` wie in M11 (gleiche Zeilen, kein Merge-Konflikt).

## Test

- Vitest: `creditUrl` in `extension/test/connect.test.ts`; Gate grün.
- Playwright mit Mock-API: Pro-Monatsrest, 402 mit Einzelanalyse-Link (öffnet
  `/de/account#einzelanalyse`), KI-Monatslimit, Rest an Einzelanalysen, Prüf-Monatslimit.
