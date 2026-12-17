# Favicon

## So sieht es aus

Browser-Tab, Lesezeichen und Startbildschirm (iOS/Android) zeigen das Anzeigenlupe-Icon:
weiße Lupe mit Anzeige und grünem Schild auf dunkelgrünem Grund. Die dunkle Variante bleibt
auch in kleinen Größen (16 px) und auf hellen wie dunklen Tab-Leisten gut erkennbar.

## Technik

Next.js-Metadatendateien im App-Wurzelordner, Next setzt die `<link>`-Tags selbst:

| Datei | Inhalt |
|---|---|
| `src/app/favicon.ico` | 16, 32, 48 px, abgerundete Ecken, transparent |
| `src/app/icon.png` | 512 px, abgerundete Ecken, transparent |
| `src/app/apple-icon.png` | 180 px, randlos deckend (iOS rundet selbst) |

Vorlage: `marke/icon-anzeigenlupe-gruen.png` aus dem Projektordner (1024 px).
Die Middleware lässt Pfade mit Punkt durch, daher keine Locale-Umleitung.

## Test

`npm run build` listet `/icon.png` und `/apple-icon.png`; nach dem Deploy
`https://anzeigenlupe.de/favicon.ico` aufrufen. Browser cachen Favicons hartnäckig:
im Zweifel neues Inkognito-Fenster.
