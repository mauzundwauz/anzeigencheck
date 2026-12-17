# M18 Google-Indexierung: Sitemap, Canonical, hreflang

## So sieht es aus

- `https://anzeigenlupe.de/sitemap.xml` listet die 9 öffentlichen Seiten je auf Deutsch und Englisch (18 Adressen), alle mit `/de` oder `/en` und ohne Weiterleitung.
- `https://anzeigenlupe.de/robots.txt` erlaubt alles außer `/api/` und `/auth/` und nennt die Sitemap.
- Jede öffentliche Seite hat ein Canonical auf sich selbst und hreflang de/en/x-default auf dieselbe Seite in der anderen Sprache.
- Login, Konto, Gerät verbinden, Admin, Impressum, Kündigen und Widerrufen-Knopf bleiben `noindex`.

## Technik

- Search Console meldete „Seite mit Weiterleitung“. Ursachen im alten Stand:
  - Die next-intl-Middleware schickte bei jeder Seite einen `Link`-Header mit `x-default = https://anzeigenlupe.de/`. `/` leitet aber auf `/de` weiter, also fand Google laufend eine weiterleitende Adresse. Abgeschaltet über `alternateLinks: false` in `src/i18n/routing.ts`.
  - Das Layout setzte hreflang `/de` und `/en` für alle Seiten, also zeigten Unterseiten auf die Startseite. Jetzt kommen Canonical und hreflang je Seite aus `src/lib/seo/seo.ts` (`pageAlternates`).
  - Es gab keine Sitemap und kein Canonical, auch `anzeigencheck.vercel.app` lieferte dieselben Seiten. Das Canonical zeigt immer auf `NEXT_PUBLIC_SITE_URL` (Standard `https://anzeigenlupe.de`).
- Weiterhin normal und kein Fehler: `http://` → `https://`, `www.anzeigenlupe.de` → `anzeigenlupe.de` (308, Vercel-Domain), `/` → `/de` (307), Konto/Admin → Login ohne Anmeldung. Solche Adressen bleiben im Bericht „Seite mit Weiterleitung“ stehen; Google indexiert stattdessen das Ziel.
- Neue öffentliche Seite: Pfad in `INDEXED_PATHS` eintragen und in `generateMetadata` `alternates: pageAlternates(locale, "/pfad")` setzen.

## Test

- `src/lib/seo/seo.test.ts`: Sitemap enthält nur `/de…`/`/en…`-Adressen, eine je Seite und Sprache, Canonical zeigt auf sich selbst.
- Nach dem Deploy: Search Console → Sitemaps → `sitemap.xml` einreichen; danach unter Seiten → „Seite mit Weiterleitung“ → „Fehlerbehebung überprüfen“.
