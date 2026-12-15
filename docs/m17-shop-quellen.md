# M17 – Offene Shop-Listen automatisch importieren

## So sieht es aus

- Jeden Morgen (04:15 UTC) lädt die Webseite die offenen Listen und gleicht sie ab:
  neue Domains kommen dazu, was die Quelle gestrichen hat, fliegt raus.
- Erste Quelle: **ČOI** (Česká obchodní inspekce), Liste „rizikové e-shopy“. Weil ČOI die Shops
  als *riskant* führt, nicht als *betrügerisch*, warnt die Erweiterung dort gelb-vorsichtig:
  „Vorsicht: riskanter Shop – steht auf der Liste riskanter Online-Shops von Česká obchodní
  inspekce (ČOI)“. In der Anzeigen-Prüfung: Hinweis `risky_shop_link` (35 Punkte, allein „mittel“).
- Eine Domain kann mehrere Quellen haben (z. B. Watchlist Internet von Hand + ČOI); die
  Warnung „betrügerisch“ geht vor.
- `/de/admin/shops`: Spalte „betrügerisch/riskant“ und „automatisch importiert“, die letzten
  Importe, und eine Ausschlussliste. **Entfernen** löscht die Domain aus allen Quellen und
  schließt sie aus, damit der Import sie nicht zurückbringt (Fehleinträge, Beschwerden).
  „Ausschluss aufheben“ macht das rückgängig.

## Quellen-Prüfung (15.12.2026)

| Quelle | Lizenz | Entscheidung |
|---|---|---|
| ČOI rizikové e-shopy | kommerziell erlaubt, ČOI als Quelle nennen, Sinn nicht verändern, Lizenz verlinken | **importiert** (als „riskant“, Link auf die ČOI-Seite mit Lizenz) |
| CERT Polska Lista Ostrzeżeń | kommerziell erlaubt, Quelle optional | **nicht importiert**: Phishing-Domains für polnische Nutzer, keine Fake-Shops; sehr groß (Hunderttausende Einträge) und weitgehend von Chromes eigenem Safe Browsing abgedeckt |
| Mendeley-Datensatz (CC BY 4.0) | erlaubt | nicht importiert: einmaliger historischer Stand, Shops längst offline |
| DoppelCart, Seitcheck, Fakeshop.ai | unklar bzw. kostenpflichtig | erst nach Lizenzklärung |

Neue Quelle: Eintrag in `src/lib/shops/feeds.ts` (`key`, Quellenname, Link, `kind`, URL,
Parser), Test dazu. Nur Listen mit Erlaubnis zur kommerziellen Nutzung.

## Technik

- Migration `0006_shop_feeds`: Primärschlüssel (domain, source), Spalten `kind`, `feed`,
  Tabelle `shop_exclusions`, `anzeigencheck_import_feed` (nur service_role, Vollabgleich je
  Feed, verweigert leere Feeds und Schrumpfen um mehr als die Hälfte), Admin-Funktionen
  für Ausschlüsse. Jeder Import steht im Admin-Protokoll.
- `GET /api/cron/shops` (Vercel Cron in `vercel.json`), geschützt mit `CRON_SECRET`.
- `/api/shops` liefert `kind` je Quelle; die Erweiterung formuliert danach.

## Einrichtung

1. SQL `0006_shop_feeds.sql` im Supabase-SQL-Editor ausführen.
2. `CRON_SECRET` in Vercel (Production) – ist gesetzt. Nach dem Merge läuft der Import
   täglich; sofort: in Vercel unter Settings → Cron Jobs „Run“.

## Test

- `npm run test:sql`: `test/shop-feeds-test.sql` (S1–S8).
- Vitest: `feeds.test.ts` (ČOI-Zeilen, leerer/fehlerhafter Download importiert nichts),
  `domain.test.ts` (betrügerisch vor riskant), `check.test.ts` (`risky_shop_link`).
