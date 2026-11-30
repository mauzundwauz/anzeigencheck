# M13 · E-Mails über eigenen SMTP-Server und im Anzeigenlupe-Design

## So sieht es aus

Alle E-Mails haben dasselbe Layout: Logo, weiße Karte mit grünem Streifen, grüner Knopf, Impressumszeile, hell und auf dem Handy einspaltig.

| Login-Link (Supabase) | Eingangsbestätigung Kündigung | Vertragsbestätigung | Handy |
|---|---|---|---|
| ![](m13-mail-login.png) | ![](m13-mail-kuendigung.png) | ![](m13-mail-bestellung.png) | ![](m13-mail-handy.png) |

## Technik

- Versand der Webseite (Kündigung, Widerruf, Vertragsbestätigung): `src/lib/mail/send.ts` mit nodemailer über SMTP, HTML und Text als Alternative.
- Layout: `src/lib/mail/template.ts` (Tabellen-Layout mit Inline-Styles, 600 px, Texte escaped). Logo als PNG unter `public/email/logo.png` (SVG zeigen viele Mail-Programme nicht).
- Supabase-Vorlagen: Quelle `src/lib/mail/auth-templates.ts`, erzeugt mit `npm run mail:templates` nach `supabase/templates/*.html`; ein Test prüft, dass die Dateien zur Quelle passen.

## Einrichtung (Thomas)

1. **Vercel → Settings → Environment Variables (Production)**, Werte wie in Supabase → Authentication → SMTP Settings:

   | Variable | Wert aus Supabase |
   |---|---|
   | `SMTP_HOST` | Host |
   | `SMTP_PORT` | Port (465 oder 587) |
   | `SMTP_USER` | Username |
   | `SMTP_PASS` | Password |
   | `SMTP_FROM` | `Sender name <Sender email>`, z. B. `Anzeigenlupe <hallo@anzeigenlupe.de>` |

   Danach neu deployen.
2. **Supabase → Authentication → Emails**: für Magic Link, Confirm signup, Change Email Address und Reauthentication den Betreff aus `supabase/templates/README.md` und den Inhalt der jeweiligen HTML-Datei einfügen, speichern.

## Test

- `npm run gate` (u. a. `src/lib/mail/mail.test.ts`: Escaping, Platzhalter, SMTP-Aufruf, Vorlagen aktuell).
- Von Hand: auf `/de/login` einen Link anfordern (Supabase-Vorlage) und auf `/de/cancel` eine Test-Kündigung senden (zwei E-Mails: an hallo@ und an die eingegebene Adresse).
