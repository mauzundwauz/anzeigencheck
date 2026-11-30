# M5b – Chatverlauf prüfen

## So sieht es aus

Auf kleinanzeigen.de markierst Du Nachrichten im Chat und wählst im Rechtsklick-Menü
„Markierten Chat mit Anzeigenlupe prüfen“. Auf den Nachrichtenseiten gibt es zusätzlich
unten rechts den Knopf „Markierten Chat prüfen“. Das Ergebnis erscheint in einer kleinen
Box mit Ampel und Hinweisen.

Die Prüfung läuft komplett im Browser. Der Chat wird nicht gesendet, nicht gespeichert
und zählt nicht zum Tageslimit.

Erkannt werden zusätzlich zu den Regeln für Anzeigen:

| Hinweis | Beispiel | Punkte |
|---|---|---|
| `fake_payment_confirmation` | „Klicke auf den Link, um Dein Geld zu erhalten“ | 35 |
| `sensitive_data_request` | Kartennummer, CVV, PIN, SMS-Code | 40 |
| `identity_request` | „Schick mir ein Foto von Deinem Ausweis“ | 25 |
| `overpayment` | „Zu viel überwiesen, schick die Differenz zurück“ | 30 |

## Technik

- `src/lib/check/chat.ts`: `evaluateChat(text)` nutzt die Chat-Regeln und die Regeln
  aus `heuristics.ts` (`matchRules`). Wird ins Content Script gebündelt.
- `extension/src/background.ts`: Kontextmenü (`contextMenus`), schickt den markierten
  Text an den Tab. `content.ts` zeigt die Box; der Knopf auf `/m-nachrichten*` liest
  `getSelection()`.
- Content Script läuft jetzt auf `https://www.kleinanzeigen.de/*`; der Anzeigen-Knopf
  erscheint weiter nur unter `/s-anzeige/`.
- `\b` ist in JS-Regex nur ASCII: Wörter mit Umlaut am Anfang („über“, „öffne“) stehen nie
  direkt hinter `\b`. Die Kurier-Regel „über Kurier“ war davon betroffen und ist korrigiert.
- Texte neutral formuliert („die Person“, „der Kontakt“), weil im Chat auch Käufer betrügen.

## Test

- Vitest: `chat.test.ts` mit Positiv- und Negativfällen (normaler Chat, Überweisung mit
  DHL-Versand, Kleinanzeigen-Link bleiben ohne Hinweis).
- Chromium mit geladener Erweiterung: Nachrichtenseite ohne Markierung zeigt den Hinweis
  zum Markieren, mit Markierung „Hohes Betrugsrisiko“; Nachricht vom Kontextmenü-Weg
  wird angezeigt; auf Anzeigenseiten erscheint nur der Anzeigen-Knopf.
- Offen: die echte Nachrichtenseite (nur mit Login erreichbar) im Live-Test.

![](m5-chat.png)
