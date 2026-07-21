# A4-Überlauf, 30-Tage-Standard und Reservier-Kärtchen

Datum: 2026-07-21 · Status: vom Nutzer freigegeben (Chat)

## Problem

1. Passt der Inhalt nicht auf eine A4-Seite, wächst die Vorschau stillschweigend in
   die Höhe; beim Druck werden überzählige Zeilen und der „Reservieren“-Block
   kommentarlos abgeschnitten (`overflow: hidden` am `.print-sheet`).
2. „Druck bis“ ist mit +2 Monaten vorbelegt; gewünscht sind +30 Tage.
3. Es fehlt ein Format, das nur den „Fürs Frühstück reservieren“-Block als
   Kärtchen auf ein A4-Blatt druckt.

## Lösung

### 1. Dreistufige Überlauf-Logik (Modi „3 x A4 quer“, „Gemeindeblatt“, „Aushang“)

Nach jedem Rendern misst das JavaScript den Inhalt in einem unsichtbaren
Mess-Container mit exakten Druckmaßen (CSS-`mm`, identisch mit `@media print`).

1. **Alles passt** → Layout unverändert inkl. „Reservieren“-Block.
2. **Zu voll** → „Reservieren“-Block weglassen.
3. **Immer noch zu voll** → hinterste Termine weglassen, bis es passt; letzte
   Tabellenzeile kursiv: „… weitere Termine auf daheimburger.de“.

Die Vorschau zeigt exakt den Druckstand. Über der Vorschau erscheint ein nicht
mitgedruckter Hinweis, sobald Stufe 2 oder 3 greift (was weggelassen wurde und
warum). Da das Logo mit `height: auto` geladen wird, werden die beiden
Druckbilder beim Start vorgeladen und die Vorschau nach dem Laden neu gemessen.

### 2. Standard-Zeitraum

„Druck von“ bleibt heute; „Druck bis“ wird heute + 30 Tage (neuer Helfer
`addDays`, `addMonths` entfällt).

### 3. Neues Format „Reservier-Kärtchen A4 hoch“

Neuer Eintrag im Ausgabe-Menü (`value="reserve"`). Ein A4-Hochblatt wird in
einem zweispaltigen Raster mit so vielen „Fürs Frühstück reservieren“-Blöcken
gefüllt, wie hineinpassen (per Messung ermittelt, kein fester Wert). Gestrichelte
Linien zwischen den Kärtchen dienen als Schnittkanten. Terminliste, Überschrift
und Kopf entfallen in diesem Modus; `@page` steht auf Hochformat.

Jedes Kärtchen trägt oben den Schriftzug „Daheimburger Dorfcafé“ und – der
Lesbarkeit wegen – nur die Kaffeetasse des Logos als blasses Wasserzeichen im
Hintergrund (`opacity` ≈ 0.12; Zuschnitt liegt als
`static/img/daheimburger-tasse.png` neben dem Original). Die Reihen strecken
sich gleichmäßig über die volle Blatthöhe; gemessen wird weiterhin mit
natürlicher Kärtchenhöhe, damit die Maximalzahl stimmt. Der gemeinsame
„Reservieren“-Block der übrigen Formate bleibt unverändert – Schriftzug und
Wasserzeichen hängen nur an der Kärtchen-Hülle.

## Nicht enthalten

- Kein automatisches Verkleinern der Schrift (bewusst verworfen: Nutzer wünscht
  Ausblenden/Kappen statt Skalieren).
- Keine Änderung der Terminlisten-Bearbeitung oder der Kalender-Synchronisierung.
