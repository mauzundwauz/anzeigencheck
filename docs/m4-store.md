# M4: Extension bereit für den Chrome Web Store

## So sieht es aus

- Eigenes Icon (grünes Schild mit Lupe) in 16/32/48/128 px.
- Im Ergebnis-Panel steht unten „Mit Konto verbinden oder Pro holen“, beim Tageslimit
  „Pro holen oder mit Konto verbinden“. Der Link öffnet `/<de|en>/connect#device=<Geräte-ID>`
  auf der Webseite. Bei Pro-Nutzern steht statt „noch X von 3“ der Hinweis „Pro“.
- Store-Texte, Datenschutz-Angaben, Screenshots (de/en, 1280×800) und Werbekachel (440×280)
  liegen unter `docs/store/`.

## Technik

- `extension/src/connect.ts`: baut die Connect-URL. Die Geräte-ID steht im Fragment, damit sie
  nicht in Server-Logs landet. Abgestimmt mit dem Webseiten-Thread (Route `/connect`,
  `POST /api/account/link`, `usage.plan`).
- `background.ts` öffnet den Tab auf Nachricht `connect` (`chrome.tabs.create`, keine neue Berechtigung).
- `CheckResult.usage.plan?: "free" | "pro"` (optional, kommt von der API).
- Manifest: `icons`, `minimum_chrome_version: 120`, Version 0.2.0.
- `npm run ext:zip`: Produktions-Build gegen `https://anzeigencheck.vercel.app` (oder `API_BASE_URL`) als ZIP.

## Test

- `npm run gate`: 23 Tests grün (neu: `connectUrl`).
- Playwright mit geladener Erweiterung: Panel für hohes Risiko, unauffällig und Tageslimit (Screenshots).
- Connect-Link gegen einen lokalen Server geklickt: neuer Tab öffnet
  `http://127.0.0.1:4011/de/connect#device=<gespeicherte Geräte-ID>`.

## Produktname austauschbar

Name seit 30.11.2026: **Anzeigenlupe** („Anzeigencheck“ kollidierte mit anzeigencheck.de). Er steht
in der Erweiterung nur als `{{PRODUCT_NAME}}` in `_locales` und wird beim Build gesetzt
(`PRODUCT_NAME=…`, Standard „Anzeigenlupe“). Das Store-Paket spricht `https://anzeigenlupe.de` an. „Kleinanzeigen“ steht nicht mehr im Namen.
Store-Bilder neu erzeugen: `PRODUCT_NAME=… npm run ext:build && PRODUCT_NAME=… node scripts/store/assets.mjs`.
