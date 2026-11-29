# Anzeigencheck

Prüft eine Anzeige auf kleinanzeigen.de mit einem Klick auf Betrug: Wo taucht das Foto
sonst noch auf? Steht der Text wortgleich in anderen Anzeigen? Enthält die Anzeige
typische Maschen (PayPal Freunde, WhatsApp, Vorkasse, „bin im Ausland“, neues Konto
bei teurem Artikel)? Ergebnis: eine Ampel mit Gründen und Fundstellen.

## Aufbau

```
extension/            Chrome-Erweiterung (Manifest V3, esbuild)
  src/extract.ts      liest die Anzeige aus der Seite
  src/content.ts      Button + Ergebnis-Panel (Shadow DOM)
  src/background.ts   Geräte-ID, Aufruf der API
src/app/api/check     POST /api/check (Next.js auf Vercel)
src/lib/check         Prüflogik: Muster, Bildersuche, Textabgleich, Bewertung
src/lib/usage         Tageslimit je Gerät (Supabase, HMAC der Geräte-ID)
supabase/migrations   Schema (nur Tageszähler)
test/                 SQL-Invarianten
docs/                 Doku je Paket
```

## Lokal ausprobieren

1. `npm ci && npm run dev` (läuft ohne Schlüssel; Bildersuche und Textabgleich werden dann übersprungen)
2. `npm run ext:build`
3. `chrome://extensions` → Entwicklermodus → „Entpackte Erweiterung laden“ → `extension/dist`
4. Eine Anzeige auf kleinanzeigen.de öffnen → „Anzeige auf Betrug prüfen“

Für die echte Bildersuche `SERPAPI_API_KEY` in `.env.local` setzen (siehe `.env.example`).

Arbeitsregeln: [`CLAUDE.md`](CLAUDE.md) · Stand: [`docs/m1-grundgeruest.md`](docs/m1-grundgeruest.md)
