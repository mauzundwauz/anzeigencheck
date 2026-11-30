# M14 – Mehrfach-Inserate fair bewerten

## So sieht es aus

Anlass: DJI Osmo Pocket 3 in Köln, 289 €, nur Abholung und Barzahlung. Die Prüfung zeigte
„Hohes Betrugsrisiko“, weil Foto und Text auf mehreren Seiten auftauchten. Das waren aber
Übersichtsseiten (Kleinanzeigen-Umkreissuchen, Quoka-Kategorien), die diese Anzeige selbst zeigen.

Jetzt gilt für private Verkäufer:

| Treffer | Gewicht | Text |
|---|---|---|
| Inserat in einem anderen Ort | 50 | „… an einem anderen Ort“ (wie bisher) |
| Inserat, Ort nicht erkennbar (oder eigener Ort unbekannt) | 25 | „Ob am selben Ort …, ließ sich nicht erkennen“ |
| Inserat im selben Ort | 0 | „Auch in N Inseraten am selben Ort … kein Warnzeichen“ |
| Übersichtsseite (Suche, Kategorie) | 5 | „Foto auf N Übersichtsseiten, vermutlich diese Anzeige“ |
| „Nur Abholung“ + Barzahlung, ohne Zahlungs-/Kontakttricks | −20 | „Vorkasse-Betrug kaum möglich“ |

Text-Treffer auf Übersichtsseiten oder im selben Ort zählen nicht mehr als kopierter Text.

Die Osmo-Anzeige landet damit bei 5 Punkten, „keine deutlichen Hinweise“: Konto 11 Tage (20),
Übersichtsseiten (5), Abholung und Barzahlung (−20). Die Hinweise bleiben sichtbar.

## Technik

- `matches.ts`: `isOverviewPage` (Titel „gebraucht kaufen“, „kaufen & verkaufen“, „In <Ort>:“),
  `hitPlace` aus dem Kleinanzeigen-Titel „… in <Bundesland> - <Ort>“, `placeKey` vergleicht nur
  den Ortsnamen, `adPlace` nimmt den Ort von der Seite oder „50667 Köln“ / „Köln (50667)“ aus dem Text.
  `splitListings` teilt Treffer in anderer Ort, unklar, selber Ort, Übersicht.
- `heuristics.ts`: `pickup_cash_only` (−20), nicht bei Versand-only und nicht, wenn Vorkasse,
  PayPal F&F, Kontakt außerhalb, Kurier- oder Auslandsgeschichte erkannt wurden.
- Snapshot hat optional `location`; Erweiterung 0.6.1 liest sie auf Kleinanzeigen
  (`#viewad-locality`) und willhaben. Ältere Versionen funktionieren weiter (Ort dann aus dem Text
  oder unbekannt).
- Nachbarorte (Kerpen bei Köln) erkennen wir ohne Geodaten nicht; sie zählen als anderer Ort,
  wenn es ein echtes Inserat ist. Umkreis-Übersichtsseiten fallen ohnehin unter „Übersicht“.

## Test

Vitest in `check.test.ts`: Osmo-Fall Köln (5 Punkte, grün), Hammelburg-Fall bleibt rot,
selber Ort = kein Warnzeichen, Abholung mildert nicht bei PayPal F&F, Ortserkennung.
