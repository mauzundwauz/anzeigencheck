# M8: Admin-Bereich

## So sieht es aus

![Admin](m8-admin.png)

`/de/admin` (nur für Admins; alle anderen bekommen die normale 404-Seite, der Link
„Admin“ erscheint nur Admins auf „Mein Konto“):

- **Kennzahlen**: Konten (neu in 7 Tagen), Pro bezahlt (≈ Monatsumsatz, offene Zahlungen),
  Pro geschenkt, verbundene Geräte, Prüfungen / aktive Geräte / KI-Analysen /
  Link-Prüfungen / Limit erreicht heute.
- **Letzte 30 Tage**: Tagessummen je Art. Zählen ab dem Einspielen von 0003.
- **Konten**: Suche nach E-Mail, Filter (Alle, Alle Pro, Pro bezahlt, Pro geschenkt),
  50 je Seite, Link zum Kunden in Stripe.
- **Pro schenken**: optional mit Enddatum (gilt bis Ende dieses Tages, deutsche Zeit) und
  Notiz; „Geschenk ändern“ und „Geschenk beenden“. Ein bezahltes Abo bleibt unberührt.
  Beschenkte sehen auf „Mein Konto“ „Geschenkt bis …“.
- **Protokoll**: wer wem wann Pro geschenkt oder entzogen hat.

## Technik

- Migration `0003_admin.sql`:
  - `anzeigencheck.admins` (nur per SQL-Editor befüllbar, keine Funktion legt Admins an),
  - `anzeigencheck.daily_stats` (Tag × Art: erlaubt, abgelehnt, aktive Geräte; keine Hashes),
  - `anzeigencheck.admin_log`, Spalten `gift_*` in `accounts`.
  - `has_pro()` = bezahltes Abo **oder** laufendes Geschenk; `device_plan` und `my_account`
    nutzen es. `my_account` liefert zusätzlich `pro_source` und `gift_until`.
  - `consume_check(hash, limit, kind)` zählt die Tagessummen mit; die alte
    2-Argument-Version zählt als `check`. Der Code fällt auf die alte Version zurück, solange
    0003 noch nicht eingespielt ist.
  - Admin-Funktionen `anzeigencheck_admin_*` laufen als angemeldete Person und prüfen in der
    Datenbank (`require_admin`), ob sie in `admins` steht. Die Seite selbst prüft zusätzlich
    `am_i_admin`. Kein service_role-Zugriff im Admin-Bereich.
- Seite `src/app/[locale]/admin` (Server-Komponente, Server-Actions, ohne Client-JS),
  Daten-Helfer `src/lib/admin/admin.ts`.

## Einrichtung (einmalig, Thomas)

1. Im Supabase-SQL-Editor (Projekt `anzeigencheck`, Frankfurt) `0003_admin.sql` ausführen.
2. Sich selbst zum Admin machen (einmal auf anzeigenlupe.de angemeldet sein):
   ```sql
   insert into anzeigencheck.admins (user_id)
   select id from auth.users where email = 'DEINE-LOGIN-ADRESSE';
   ```
3. PR mergen, dann `https://anzeigenlupe.de/de/admin` öffnen.

## Test

- `npm run test:sql`: neue Suite `test/admin-test.sql` (39 Prüfungen, G1–G10): Nicht-Admins
  und anon werden überall abgewiesen, Geschenk mit/ohne Enddatum, abgelaufenes Geschenk ist
  wieder kostenlos, Entziehen lässt Stripe unberührt, Protokoll, Tageszähler je Art,
  Rechte, Löschkaskade. Die bisherigen Suiten bleiben grün.
- `npm run gate` grün (u. a. neue Tests für Tagesauffüllung und Enddatum), `npm run build` grün.
- Seite mit Testdaten im Browser angesehen: Desktop, Handy 390 px ohne seitliches Scrollen,
  Dunkelmodus.
