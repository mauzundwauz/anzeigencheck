# M13 – Nur echte Fotokopien zählen

## So sieht es aus

„Das Foto findet sich an N anderen Stellen“ erscheint nur noch, wenn dort wirklich dasselbe
Foto steckt. Anlass: Hermès Kelly 32 auf Vinted. Google Lens lieferte als „exakte Treffer“
zehn Händlerseiten mit anderen Fotos derselben Tasche, und wir haben das als kopiertes Foto
gewertet. Bei Markenware (Taschen, Sneaker, Handys vor weißem Hintergrund) passiert das oft.

## Technik

- `src/lib/check/photo-compare.ts`: Jedes Lens-Ergebnis bringt ein Vorschaubild mit. Wir laden
  das Anzeigenfoto und die Vorschaubilder, bilden je einen 64-Bit-Differenz-Hash (dHash, mit
  `sharp`) und vergleichen. Mehr als 12 abweichende Bits = anderes Foto, der Treffer fällt weg.
  Zusätzlich wird ein quadratischer Mittelausschnitt verglichen, weil Vorschaubilder oft
  quadratisch beschnitten sind.
- Im Zweifel bleibt der Treffer: kein Vorschaubild, Ladefehler oder Anzeigenfoto nicht ladbar.
  So versteckt ein Netzwerkfehler nie eine echte Kopie.
- Vorschaubilder nur von `serpapi.com`, `gstatic.com`, `googleusercontent.com` (https).
  Das Anzeigenfoto kommt aus dem bereits geprüften Bild-Host der Plattform.
- Nichts wird gespeichert, Bilder leben nur während der Prüfung. Vorschaubild-URLs gehen
  nicht an die Erweiterung zurück.
- `sharp` jetzt direkte Abhängigkeit (war schon über Next.js installiert).

## Test

- Vitest `photo-compare.test.ts`: gleiches Foto verkleinert und quadratisch beschnitten bleibt,
  anderes Foto fällt weg, nicht vergleichbare Treffer bleiben, fremde Hosts werden nie geladen.
- Abstände im synthetischen Test: gleiches Foto 1, leicht verschoben 8, anderes Foto 21.
