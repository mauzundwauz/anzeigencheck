# Anzeigencheck — Arbeitsregeln für Claude

Chrome-Erweiterung + Prüf-API, die Kleinanzeigen-Inserate per Klick auf Betrug prüft
(Rückwärts-Bildersuche, exakter Textabgleich, typische Betrugsmuster, später KI-Analyse).
Team: Thomas und Claude. Ziel: zuerst nur Chrome-Erweiterung, App später; Geld verdienen
über Free-Tier + Pro-Abo.

## Grundsätze

- **Keine Speicherung von Anzeigen.** Die API verarbeitet die Anzeige nur im Request.
  Gespeichert werden nur der Tageszähler je Gerät (HMAC der Geräte-ID) und, nur für Pro,
  das Konto (E-Mail in Supabase Auth, Abo-Status, HMACs der verbundenen Geräte).
- Kostenlos bleibt ohne Konto. Ein Konto braucht man nur für Pro.
- Die API nimmt nur Bilder von `img.kleinanzeigen.de` an, damit niemand unser bezahltes
  Suchkontingent für beliebige Bilder nutzt.
- Bezahlte Suchen (SerpApi) nur nach bestandenem Limit-Check.
- Rechte und Limits nur mit Invariantentests (SQL-Suite unter `test/`).
- Kein Service-Rolle-Zugriff außer über gekapselte Funktionen (`consume_check`,
  `device_plan`, `link_device`, `sync_subscription`, `fake_shop_list`).
- Anleihen aus Sirnox/KUPPLR (Struktur, Gate, Regeln) und WMIT (guest/trial/pro,
  Credits, Job-Muster), aber kein Fork: dieses Repo bleibt schlank.

## Arbeitsweise

- Deutsch, Du-Form, kurz und direkt; Entscheidungen statt Rückfragen, Annahmen nennen.
- Je Paket ein Branch und ein Pull Request gegen `main`; CI grün; kurze Doku unter
  `docs/` (So sieht es aus · Technik · Test).
- Code, Schema und Commits auf Englisch. Texte: Web über next-intl (`messages/de|en.json`),
  Erweiterung über `extension/_locales/de|en`. `npm run check` prüft gleiche Schlüssel.
- ESLint strikt: kein `as any`, keine unbenutzten Variablen, kein `ts-ignore`.
- Thomas arbeitet nur im Browser. Claude pusht den Branch und öffnet den PR; Thomas mergt.

## Migrationen

- `supabase/migrations/NNNN_name.sql`, fortlaufend, ab 0001. Invarianten im Kopf der
  Migration, geprüft in `test/*-test.sql` (eine Transaktion, Rollback, letzte Zeile
  `ALL OK | t`).

## Befehle

| Befehl | Was |
|---|---|
| `npm run dev` | Web + API lokal (ohne Supabase: Limit im Speicher) |
| `npm run gate` | Typecheck, ESLint, Texte, Vitest |
| `npm run build` | Next.js-Build |
| `npm run ext:build` | Erweiterung nach `extension/dist` (`API_BASE_URL=…` für das Ziel) |
| `npm run test:sql` | Migrationen + SQL-Suiten gegen leeres PostgreSQL (libpq-Variablen) |

## Infrastruktur

- Vercel-Projekt `anzeigencheck` (Team thomas-poschens-projects), mit dem Repo verbunden.
- Supabase: eigenes Projekt `anzeigencheck` in Frankfurt (Entscheidung 30.11.2026, wegen eigener
  Nutzerkonten). Schema `anzeigencheck`, Funktionen `public.anzeigencheck_*`. Bis zum Umzug liegt
  der Tageszähler noch im WMIT-Projekt (ref `stsmsvyatuifnaslkqes`); dort nie WMIT-Objekte anfassen.
  Einrichtung: `docs/m4-webseite-konto.md`.
- Stripe: Pro-Abo 3,99 €/Monat über Checkout + Kundenportal, Webhook `/api/stripe/webhook`.
- Umgebungsvariablen: `.env.example`. Nie Geheimnisse in Code, Commits oder Chat.
