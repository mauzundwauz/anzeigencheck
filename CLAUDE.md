# Anzeigencheck — Arbeitsregeln für Claude

Chrome-Erweiterung + Prüf-API, die Kleinanzeigen-Inserate per Klick auf Betrug prüft
(Rückwärts-Bildersuche, exakter Textabgleich, typische Betrugsmuster, später KI-Analyse).
Team: Thomas und Claude. Ziel: zuerst nur Chrome-Erweiterung, App später; Geld verdienen
über Free-Tier + Pro-Abo.

## Grundsätze

- **Keine Speicherung von Anzeigen oder Nutzerdaten.** Die API verarbeitet die Anzeige nur
  im Request. Gespeichert wird allein der Tageszähler je Gerät (HMAC der Geräte-ID).
- Die API nimmt nur Bilder von `img.kleinanzeigen.de` an, damit niemand unser bezahltes
  Suchkontingent für beliebige Bilder nutzt.
- Bezahlte Suchen (SerpApi) nur nach bestandenem Limit-Check.
- Rechte und Limits nur mit Invariantentests (SQL-Suite unter `test/`).
- Kein Service-Rolle-Zugriff außer über gekapselte Funktionen (`consume_check`).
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
- Supabase: kein eigenes Projekt, sondern im WMIT-Projekt (ref `stsmsvyatuifnaslkqes`, eu-west-1),
  sauber getrennt: Schema `anzeigencheck`, Funktion `public.anzeigencheck_consume_check`.
  Nie WMIT-Objekte anfassen. Eigener Secret Key `anzeigencheck` für Vercel.
- Umgebungsvariablen: `.env.example`. Nie Geheimnisse in Code, Commits oder Chat.
