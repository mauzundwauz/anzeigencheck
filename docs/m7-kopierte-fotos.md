# M7 – Foto in fremden Inseraten

## So sieht es aus

Findet die Bildersuche dasselbe Foto in einem anderen Inserat (Kleinanzeigen, willhaben,
markt.de, Quoka, Shpock, Vinted, Locanto), erscheint bei privaten Verkäufern:
„Dasselbe Foto steckt in N anderen Inserat(en) …“ mit 50 Punkten, also allein schon
„hohes Risiko“. Anlass: echte Betrugsanzeige (DJI Osmo Pocket 3, 198 €), deren Foto
auch in einer Anzeige in Hammelburg steckte. Sie kam vorher nur auf Gelb (35 Punkte).

Bei gewerblichen Verkäufern bleibt es beim kleinen Hinweis (5 Punkte), weil Händler
dieselben Fotos auf mehreren Kanälen nutzen.

## Technik

- `matches.ts`: `isOtherListing` erkennt ein Inserat an der Anzeigen-URL (`/s-anzeige/…`),
  am Host oder an der Quelle (`CLASSIFIEDS_HOSTS`) oder am Kleinanzeigen-Titelformat
  „… in <Bundesland> - <Ort>“ (Lens versteckt die URL oft hinter `google.com/goto`).
  Nur echte Bundesländer zählen, damit „Fahrrad in Rot - Neu“ nicht greift.
- `imageFindings`: neuer Hinweis `image_in_other_listing` (50), die übrigen Treffer
  zählen weiter als `image_found_elsewhere`.
- Erweiterung 0.4.1 (neuer Text in `_locales`).

## Test

Vitest in `check.test.ts`: Osmo-Fall (1 Inserat + 3 andere Treffer → rot),
Erkennung über URL, Host, Quelle und Titel, kein Treffer bei „in Rot - Neu“,
Händler bleibt bei 5 Punkten.
