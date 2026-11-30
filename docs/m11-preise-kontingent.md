# Preise und Kontingente (Pro 4,99 €, Einzelanalyse 1,99 €)

## So sieht es aus

- **Kostenlos:** 5 Prüfungen pro Gerät und Tag, ohne Konto.
- **Pro, 4,99 €/Monat:** 150 Prüfungen und 30 KI-Analysen pro Konto und Kalendermonat. Alle verbundenen
  Geräte (bis zu 5) teilen sich das Kontingent, ein geteiltes Konto lohnt sich also nicht. Am 1. gibt es ein
  neues Kontingent. „Mein Konto“ zeigt den Verbrauch des Monats.
- **KI-Einzelanalyse, 1,99 € einmalig:** Kauf unter „Mein Konto“ (kostenloses Konto nötig). Eine Analyse nutzt
  zuerst das Pro-Kontingent, dann gekaufte Einzelanalysen. Schlägt die Analyse fehl, wird nichts verbraucht.
- Preisseite, FAQ, Hilfe, Datenschutz und Store-Texte nennen die neuen Zahlen.

## Technik

- Migration `0004_quota_credits.sql`: `monthly_usage` (Konto, Monat, Art, Zähler), `accounts.ai_credits`,
  `credit_purchases` (Stripe-Checkout-ID als Schutz gegen doppelte Gutschrift). Funktionen
  `consume_month`, `consume_ai`, `refund_ai`, `grant_credits` (nur service_role), `my_usage` (eigenes Konto).
- Monat = Kalendermonat Europe/Berlin. Die Zahlen stehen in der App (`PRO_CHECKS_PER_MONTH`,
  `PRO_AI_PER_MONTH`), die Tagesgrenzen pro Gerät bleiben als Bremse.
- `/api/check`: Free wie bisher; Pro erst Tagesbremse, dann Monatskontingent. Antwort `usage.period` =
  `day` oder `month`; Fehler `limit_reached` mit `period`.
- `/api/analyze`: `consume_ai` entscheidet (Pro-Kontingent, sonst Guthaben, sonst `pro_required`).
- `/api/billing/credit`: Stripe Checkout `mode: payment` mit `metadata.kind = ai_credit`. Der Webhook schreibt
  das Guthaben bei `checkout.session.completed` (bezahlt) oder `checkout.session.async_payment_succeeded`.

## Einrichtung (Thomas)

1. SQL von `0004_quota_credits.sql` im Supabase-Projekt ausführen.
2. Stripe: am Pro-Produkt einen neuen Preis 4,99 €/Monat anlegen, alten Preis archivieren (laufende Abos
   behalten ihren Preis). Neues Produkt „KI-Einzelanalyse“ mit Einmalpreis 1,99 € anlegen.
3. Vercel (Production): `STRIPE_PRICE_PRO` = neue Preis-ID, `STRIPE_PRICE_AI_SINGLE` = Preis-ID der
   Einzelanalyse, `FREE_CHECKS_PER_DAY` auf 5 setzen oder löschen. Danach neu deployen.
4. Stripe-Webhook: zusätzlich `checkout.session.async_payment_succeeded` abonnieren.

## Test

- `npm run test:sql`: neue Suite `test/quota-test.sql` (Q1–Q8) grün, alte Suiten unverändert grün.
- `npm run gate` grün, neuer Vitest für `creditsOf`.
