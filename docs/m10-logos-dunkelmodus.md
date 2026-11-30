# Webseite: Plattform-Logos und Hell/Dunkel-Modus

## So sieht es aus

- **Logos:** Kleinanzeigen, willhaben, markt.de und Vinted erscheinen als Logo-Kacheln unter „Funktioniert auf“
  (Startseite unter dem Hero), im Band „Für diese Plattformen“ (So funktioniert’s) und als Plattform-Zeile
  der Textprüfung. Daneben steht jeweils: „Marken und Logos gehören den jeweiligen Inhabern. Anzeigenlupe ist
  unabhängig und gehört zu keiner dieser Plattformen.“
- **Dunkelmodus:** Die Seite folgt der Systemeinstellung. Der Knopf mit Mond/Sonne im Header schaltet um;
  die Wahl bleibt im Browser gespeichert (`localStorage.theme`). Die grüne Markenfarbe bleibt.

## Technik

- Logos unverändert (nur verkleinert) unter `public/platforms/`; markt.de als SVG ohne Inkscape-Metadaten.
  Sie stehen in beiden Modi auf weißen Kacheln, damit Vinted (Petrol) und markt.de (Grau) auch dunkel lesbar
  bleiben. Komponente: `src/components/site/platform-logos.tsx`.
- Rein nominative Nennung: keine Verlinkung, keine Formulierung wie „Partner“ oder „empfohlen von“.
- Farben laufen über Tokens in `src/app/globals.css`. Dunkle Werte gelten für `:root[data-theme="dark"]`
  und, ohne gespeicherte Wahl, über `prefers-color-scheme`. Neue Tokens: `tint`, `tint-ink`, `band-a/b`,
  `danger-*`, `warn-*` (ersetzen feste Hex-Werte in den Seiten).
- Ein kleines Skript im `<head>` (`THEME_SCRIPT` in `theme-toggle.tsx`) setzt `data-theme` vor dem ersten
  Zeichnen, damit nichts aufblitzt.
- Hero und Footer sind in beiden Modi dunkel; Illustrationen bekommen im Dunkelmodus runde Ecken und
  etwas weniger Helligkeit (Klasse `art`).

## Test

- `npm run gate` grün.
- Screenshots hell/dunkel bei 1024 und 390 px (Start, So funktioniert’s, Prüfen, Hilfe), kein waagrechtes
  Scrollen. Umschalter geklickt: Wechsel sofort, nach Neuladen bleibt die Wahl.

![Start hell und dunkel](m10-hell-dunkel.png)

![Plattform-Band dunkel](m10-plattformen-dunkel.png)
