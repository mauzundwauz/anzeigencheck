# Stripe live schalten

Der Code unterscheidet Test und Live nur am Schlüssel (`sk_test_…` / `sk_live_…`, siehe
`src/lib/billing/stripe.ts`). Für Live braucht es also nur neue Werte in Vercel, keinen Code.

## So sieht es aus

Nach dem Umstellen läuft auf anzeigenlupe.de alles wie im Testmodus, nur mit echtem Geld:
Pro-Abo 4,99 €/Monat, KI-Einzelanalyse 1,99 €, Kundenportal zum Kündigen.

## Schritte (Stripe-Dashboard, Schalter oben auf **Live**)

1. **Konto aktivieren:** Firmendaten P² Ventures UG, Bankkonto für Auszahlungen, Ausweis des
   Vertreters. Ohne Aktivierung gibt es keinen `sk_live_…`.
2. **Produkte:** Im Testmodus das Pro-Produkt öffnen → **In Live-Modus kopieren** (oder neu anlegen).
   Name, den Kunden in Checkout und Beleg sehen: **Anzeigenlupe Pro** bzw. **Anzeigenlupe KI-Einzelanalyse**
   (falls im Test noch „Anzeigencheck“ steht, live umbenennen).
   - Pro: wiederkehrend, monatlich, **4,99 EUR**, Steuerverhalten „inklusive“.
   - KI-Einzelanalyse: einmalig, **1,99 EUR**, Steuerverhalten „inklusive“.
   Danach die beiden **Live-Preis-IDs** (`price_…`) notieren. Test-IDs funktionieren live nicht.
3. **Webhook:** Entwickler → Webhooks (Workbench → Event-Ziele) → Ziel hinzufügen:
   - URL `https://anzeigenlupe.de/api/stripe/webhook`
   - Ereignisse: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `customer.subscription.created`, `.updated`, `.deleted`, `.paused`, `.resumed`
   - API-Version wie beim Test-Webhook.
   Danach das **Signing secret** (`whsec_…`) kopieren. Nur diesen einen Endpoint anlegen, der Code
   kennt genau ein Secret.
4. **Kundenportal:** Einstellungen → Billing → Kundenportal (Live separat!): Kündigen erlauben
   (zum Periodenende), Zahlungsmethode ändern, Rechnungen anzeigen; Links zu AGB und Datenschutz
   (`https://anzeigenlupe.de/de/terms`, `/de/privacy`) eintragen; speichern.
5. **Branding und Belege:** Einstellungen → Branding (Logo, Farbe), Einstellungen → Kunden-E-Mails:
   „Erfolgreiche Zahlungen“ einschalten, damit Kunden einen Beleg bekommen.
6. **Secret Key:** Entwickler → API-Schlüssel → Live-Secret-Key (`sk_live_…`) oder besser ein
   eingeschränkter Schlüssel (`rk_live_…`) mit Schreibrechten auf Checkout Sessions, Customers,
   Customer Portal, Subscriptions (lesen) und Webhook Endpoints (lesen).

## Vercel (Projekt anzeigencheck → Settings → Environment Variables, nur Production)

| Variable | Neuer Wert |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_live_…` bzw. `rk_live_…` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` des Live-Webhooks |
| `STRIPE_PRICE_PRO` | Live-`price_…` 4,99 € |
| `STRIPE_PRICE_AI_SINGLE` | Live-`price_…` 1,99 € |

Danach **Deployments → letztes Production-Deployment → Redeploy**. Werte nie in Code oder Chat.

## Testdaten in Supabase aufräumen

Konten aus dem Testmodus haben eine Test-Kunden-ID (`cus_…`). Live kennt sie nicht, Checkout und
Kundenportal würden mit Fehler abbrechen. Im SQL-Editor des Projekts anzeigencheck:

```sql
begin;
-- test subscriptions: drop Stripe ids and status (gifted Pro from the admin area stays)
update anzeigencheck.accounts
   set stripe_customer_id = null, stripe_subscription_id = null,
       subscription_status = 'none', current_period_end = null
 where stripe_customer_id is not null;
-- test purchases of single AI analyses
update anzeigencheck.accounts a
   set ai_credits = greatest(0, a.ai_credits - p.n)
  from (select user_id, sum(credits) as n from anzeigencheck.credit_purchases group by user_id) p
 where p.user_id = a.user_id;
delete from anzeigencheck.credit_purchases;
commit;
```

## Test

1. Auf anzeigenlupe.de mit eigenem Konto einloggen → Pro holen → mit echter Karte zahlen.
2. Konto zeigt Pro, Erweiterung zeigt Pro-Kontingent 150/30, Bestellbestätigung kommt per Mail.
3. Stripe → Webhooks → Live-Ziel: alle Zustellungen 200.
4. Abo verwalten → Kundenportal öffnet sich → kündigen; in Stripe die Zahlung erstatten.
5. Optional KI-Einzelanalyse kaufen und genauso erstatten.

Hinweis Steuer: Die Preise sind Bruttopreise, der Code nutzt Stripe Tax nicht. Stripe-Belege weisen
deshalb keine MwSt. aus; ob dafür Rechnungen mit MwSt. nötig sind, klärt der Steuerberater.
