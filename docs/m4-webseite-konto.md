# M4: Webseite, Konto und Pro-Abo

Marke: **Anzeigenlupe** (Domain anzeigenlupe.de, seit 30.11.2026; Code und Repo heißen weiter `anzeigencheck`).

## So sieht es aus

![Startseite](m4-landing.png)

- **Startseite** `/de` (und `/en`): Erklärung, Beispiel-Ergebnis mit Ampel, „So funktioniert’s“,
  die vier Prüfungen, Abgrenzung (ein Klick, kein Konto, keine Speicherung), Preise, Fragen.
  Der Store-Knopf zeigt „Bald im Chrome Web Store“, bis `NEXT_PUBLIC_CHROME_STORE_URL` gesetzt ist.
- **Anmelden** `/de/login`: nur E-Mail, Anmeldelink ohne Passwort; neue Konten entstehen dabei.
  Kostenlos bleibt ohne Konto.
- **Mein Konto** `/de/account`: Plan, Prüfungen heute, Pro holen (Stripe Checkout),
  Abo verwalten (Stripe-Kundenportal), verbundene Geräte (bis 5, einzeln entfernbar).
- **Verbinden** `/de/connect#device=<id>`: öffnet die Erweiterung. Nach dem Login wird das
  Gerät dem Konto zugeordnet; ab dann gilt Pro in diesem Chrome.
- **Datenschutz** `/de/privacy`, **Impressum** `/de/imprint`: Anbieter ist Anzeigenlupe c/o
  P² Ventures UG (haftungsbeschränkt), Kontakt hallo@anzeigenlupe.de (30.11.2026). Dieselbe Adresse
  nutzt die Kontaktseite, solange `NEXT_PUBLIC_CONTACT_EMAIL` nichts anderes vorgibt.

## Technik

- Übernommen aus der KUPPLR-Basis: Supabase-SSR-Clients und Session-Refresh in der Middleware
  (`lib/supabase/*`), Login-Callback (`app/auth/callback`), Bot-Schutz (Honeypot, Mindestzeit,
  optional Turnstile: `lib/turnstile/verify.ts`, `components/turnstile-field.tsx`),
  Stripe-Schlüsselprüfung per Präfix, Impressum nicht indexiert.
- Migration `0002_accounts.sql`: `anzeigencheck.accounts` (Stripe-Kunde, Abo-Status),
  `anzeigencheck.device_links` (HMAC der Geräte-ID → Nutzer). Zugriff nur über Funktionen:
  `my_account`, `my_devices`, `unlink_device` (angemeldete Person, `auth.uid()`);
  `link_device`, `device_plan`, `sync_subscription` (nur service_role).
- `/api/check`: Plan des Geräts → Limit 3 (free) oder `PRO_CHECKS_PER_DAY` (pro, Fair Use 100).
  Antwort enthält `usage.plan`.
- Stripe: `/api/billing/checkout`, `/api/billing/portal`, `/api/stripe/webhook`
  (`checkout.session.completed`, `customer.subscription.*`; der Webhook liest das Abo immer
  frisch von Stripe, damit Ereignisse in falscher Reihenfolge nichts kaputt machen).

## Einrichtung (einmalig, Thomas)

1. **Supabase**: neues Projekt `anzeigencheck`, Region Frankfurt (eu-central-1). Im SQL-Editor
   `0001_check_usage.sql` und `0002_accounts.sql` nacheinander ausführen.
   Authentication → URL Configuration: Site URL `https://anzeigenlupe.de`,
   Redirect URLs `https://anzeigenlupe.de/auth/callback` und `https://anzeigencheck.vercel.app/auth/callback`.
   Authentication → SMTP: eigenen Mailversand eintragen (eigener SMTP-Server), denn der eingebaute
   Versand schickt nur an Team-Adressen und wenige Mails pro Stunde.
2. **Stripe**: Produkt „Anzeigencheck Pro“, Preis 3,99 € monatlich → `price_…`.
   Webhook auf `https://anzeigenlupe.de/api/stripe/webhook` mit den Ereignissen
   `checkout.session.completed`, `customer.subscription.created/updated/deleted/paused/resumed`.
   Kundenportal in den Stripe-Einstellungen aktivieren (Kündigen erlauben).
3. **Vercel** (Production): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` (neu, aus dem neuen Projekt), `SUPABASE_URL` löschen oder auf die
   neue URL setzen, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO`.
   Danach neu deployen. Der Tageszähler läuft dann im neuen Projekt; im WMIT-Projekt können
   Schema `anzeigencheck` und `public.anzeigencheck_consume_check` später entfernt werden.

## Test

- `npm run gate` grün (Typecheck, ESLint, Texte, 20 Vitest-Tests), `npm run build` grün.
- `npm run test:sql`: neue Suite `test/accounts-test.sql` mit über 30 Prüfungen (A1–A8):
  Plan je Abo-Status, Gerätelimit 5, Umhängen eines Geräts, nur eigene Daten, Rechte
  anon/authenticated/service_role, Löschkaskade.
- Seiten im Browser angesehen (Desktop, Handy 390 px ohne seitliches Scrollen, Dunkelmodus).
  Login, Checkout und Webhook laufen erst nach der Einrichtung oben end-to-end.
