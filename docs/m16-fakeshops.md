# M16 – Fake-Shop-Warnung

## So sieht es aus

![Warnung](m16-fakeshop-warnung.png) ![Nicht gelistet](m16-fakeshop-nicht-gelistet.png)

- **Lupen-Symbol in der Chrome-Leiste (neu):** Klick darauf prüft den Shop im aktuellen Tab.
  Steht er auf der Liste: rote Box „Achtung: bekannter Fake-Shop“, immer mit Quelle
  („steht auf der Liste betrügerischer Online-Shops von *Quelle*“), Datum und Link zur Quelle.
  Sonst: „steht nicht auf unserer Liste … nicht gelistet heißt nicht sicher“.
- Darunter zwei Knöpfe: „Bei Google Safe Browsing prüfen“ (nur `https://<domain>/` geht an
  Web Risk, zählt auf das Link-Tageslimit) und „Beim Fakeshop-Finder der Verbraucherzentrale
  prüfen“ (öffnet deren Seite, Adresse liegt in der Zwischenablage).
- **Automatisch warnen (Opt-in):** Häkchen im Popup. Chrome fragt nach der optionalen
  Berechtigung „tabs“. Danach bekommt jeder gelistete Shop ein rotes „!“ am Symbol und eine
  Systembenachrichtigung (einmal je Shop und Browsersitzung).
- **Anzeigen-Prüfung:** Verlinkt eine Anzeige auf einen gelisteten Shop, kommt der Hinweis
  „Die Anzeige verlinkt auf *domain*. Dieser Shop steht auf der Liste … von *Quelle*“ (50 Punkte).
- **Admin:** `/de/admin/shops` – Domains einfügen (eine pro Zeile, `www.`/Pfade werden
  entfernt), Quelle (Pflicht, wird Nutzern gezeigt), Link, „gelistet seit“; Suche, Entfernen.
  Jede Änderung steht im Admin-Protokoll.

## Datenquellen (Stand 15.12.2026)

Weder Watchlist Internet / Fake-Shop Detector (ÖIAT) noch der Fakeshop-Finder der
Verbraucherzentrale bieten eine offene API oder einen Daten-Feed an. Ihre Listen sind
redaktionelle Datenbanken (Datenbankherstellerrecht, §§ 87a ff. UrhG); massenhaftes Abgreifen
ohne Erlaubnis ist rechtlich riskant. Darum: **nur Einträge mit Kooperation oder Erlaubnis**,
und jede Warnung nennt die Quelle (Einstufung als Fake-Shop ist geschäftsschädigend).
Ohne Einträge warnt nichts; Popup und Fakeshop-Finder-Knopf funktionieren trotzdem.

## Technik

- Migration `0005_fake_shops`: Tabelle `anzeigencheck.fake_shops` (Domain normalisiert,
  Quelle, Link, Datum), Admin-Funktionen `anzeigencheck_admin_shop_add/remove`,
  `anzeigencheck_admin_shops`, für die API nur `anzeigencheck_fake_shop_list` (service_role).
- `src/lib/shops/domain.ts`: `shopDomain` (Normalisierung, Punycode), `domainCandidates`
  (Subdomains treffen die gelistete Domain, nicht umgekehrt), `hashDomain` (SHA-256),
  `matchShop`, `fakeShopLinks`.
- `GET /api/shops`: Liste als `{sources, entries: [hash, quelle, datum]}`, keine Domain im
  Klartext, CDN-Cache 1 h. Kein Zähler, kein Gerät, keine besuchte Adresse.
- Erweiterung 0.8.0: `shops.ts` lädt die Liste bei Installation/Start und alle 6 h
  (`alarms`), Abgleich lokal; Popup `popup.html/ts`. Neue Berechtigungen `activeTab`,
  `alarms`, `notifications` (ohne Warnhinweis bei der Installation), optional `tabs`.
- Datenschutz: neuer Abschnitt „Fake-Shop-Warnung“ (s10).

## Einrichtung

1. SQL `supabase/migrations/0005_fake_shops.sql` im Supabase-SQL-Editor ausführen.
2. Nach Zusage einer Quelle die Domains unter `/de/admin/shops` eintragen.
3. Chrome Web Store: Begründungen für die neuen Berechtigungen –
   `activeTab`: „Prüft nach Klick auf das Symbol, ob der Shop im aktuellen Tab auf der
   Fake-Shop-Liste steht.“ · `alarms`: „Lädt die Fake-Shop-Liste alle 6 Stunden neu.“ ·
   `notifications`: „Warnt, wenn ein gelisteter Fake-Shop geöffnet wird (nur nach Opt-in).“ ·
   `tabs` (optional): „Nur wenn der Nutzer die automatische Warnung einschaltet; der Abgleich
   läuft lokal.“

## Test

- `npm run test:sql`: `test/fake-shops-test.sql` (F1–F6: Rechte, Nicht-Admin, Normalform,
  Quelle Pflicht, Protokoll, Liste nur für service_role).
- Vitest: `src/lib/shops/domain.test.ts` (Normalisierung, Punycode, Hash-Liste ohne Klartext,
  Subdomain-Treffer), `check.test.ts` (Anzeigen-Link auf gelisteten Shop → Hinweis mit Quelle).
- Von Hand: Erweiterung bauen, unter `/de/admin/shops` eine Test-Domain mit Quelle „Test“
  eintragen, in der Erweiterung unter `chrome://extensions` „Service Worker“ → 
  `chrome.storage.local.remove("shopList")` und neu laden (oder 6 h warten), Domain öffnen,
  Symbol klicken → rote Box. Danach Test-Domain wieder entfernen.
