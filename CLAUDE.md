# Knechtgarten-Tools – gemeinsame Regeln

Alle Tools liegen als einzelne HTML-Dateien in `app/` (Supabase, Deploy über GitHub auf Hostinger).
Vorlage für Aussehen und Bedienung ist das **Offerten-Tool** (Tool A–D, v. a. `app/tool-c-live-v1.html`).
Jedes neue Tool übernimmt diesen Stil – nichts neu erfinden.
Gesamtüberblick (Tools, Anbindungen, Datenbank, Neustart auf neuem PC): `docs/KNECHT-TOOL-AUFBAU.md` – bei grösseren Änderungen nachführen.

## Pflicht in jeder Seite (`<head>`, direkt nach `<meta charset>`)
```html
<script src="/kg-pw-schutz.js?v=5"></script>
<script src="/kg-stil.js?v=193"></script>
```
- `kg-pw-schutz.js`: hält Passwort-Manager (Dashlane …) von allen Feldern ausser dem Login fern.
- `kg-stil.js`: gemeinsame Icons und Knopfstil (siehe unten).

## Icons
- Knopf-Icons (Stift, Abfalleimer, Kopieren, Foto, Schloss, Schliessen, Häkchen, Hochladen, Auge, Notiz, Zahnrad …)
  kommen **immer aus `app/kg-stil.js`** (`KG.pfade`, `KG.icon('edit', 14)`). Nie ein eigenes, ähnliches Icon zeichnen.
- Fehlt ein Knopf-Icon, wird es in `kg-stil.js` ergänzt (Form aus dem Offerten-Tool, sonst neu im gleichen Stil) und von dort genommen.
- Tools mit eigener Icon-Liste: Sprite `<symbol id="i-…">` wird von `kg-stil.js` automatisch umgestellt;
  ein JS-Objekt mit Pfaden direkt danach mit `KG.uebernehmen(LISTE)` angleichen.
- Stil: Linien-Icons, 24x24, Strich 1.5px, keine Füllung, Farbe über `currentColor`. Keine Emoji als Icons.
- Überschrift-Icons (z. B. bei aufklappbaren Abschnitten) dürfen eigene sein.

## Knöpfe
- Runder Icon-Knopf: Klasse `kg-ibtn` (24px, Rand `--line`, weiss, Icon grau). Löschen: `kg-ibtn danger` (Hover rot).
  Mehrere Knöpfe einer Zeile rechts nebeneinander, Löschen immer mit Abfalleimer und Sicherheitsfrage.
- In Listen: reine Aktions-Knöpfe (Bearbeiten, Kopieren, Löschen …) bekommen `kg-hover` → erscheinen erst beim Darüberfahren über die Zeile (`tr` oder `.kg-zeile`), ohne Maus immer sichtbar.
  Zustands-Anzeigen (Status, EB, Foto vorhanden …) bleiben immer sichtbar. Öffnen = Klick auf die ganze Zeile statt Stift.
- Text-Knöpfe wie im Offerten-Tool: `btn btn-primary` (dunkelblau), `btn btn-ghost` (weiss mit Rand).

## Kacheln (Kunde, Mitarbeitende, Startseite)
- Kopf weiss mit feiner Linie, nur das Icon farbig (22px, gefüllt, Farbe aus `KG.palette`). Keine vollen Farbbalken; Ausnahme: Listen im Pendenzen-Tool.
- Alle Kacheln immer zeigen, jede am gleichen Platz. Ohne Inhalt: Text mit `nixT(…)` → Kachel tritt optisch zurück; «Lädt …» und Fehler mit `leerT(…)`.

## Schrift
- Nur diese Grössen: 11 (Beschriftung), 12 (Nebentext), 13 (Text, Tabellen), 14, 16 (Titel, Eingaben am Handy), 19 (Seitentitel); 22 und mehr nur für grosse Zahlen/Titel. Keine halben Pixel. Ausnahme: Druckblätter.
- Graue Schrift immer `#5F6670` (`--muted`). `#8B9097` ist zu hell für Text, nur für Linien, Flächen und Platzhalter in Feldern.

## Gemeinsame Leiste & Tool-Icons
- `kg-stil.js` ersetzt in jedem `<header class="app">` «Zurück» + Titel durch den Tool-Umschalter (Icon + Name + Menü aller Tools).
  Neue Seite eines Tools → Dateiname in `TOOLS[].seiten` in `kg-stil.js` eintragen. Neues Haupttool → Eintrag in `TOOLS` + Icon in `TI`.
- Aufbau der dunklen Leiste (macht `kg-stil.js` automatisch): [Tool-Umschalter][Reiter des Tools …][Tool-Icons] … [Hilfe ?][Personen-Menü].
  Reiter = Hauptseiten des Tools, entweder `<nav>` im Kopf (Offertentool) oder `<nav class="subnav">` direkt nach dem Header (wird in die Leiste verschoben, `#subnav` bleibt erhalten).
  Kein eigenes Zahnrad, kein eigener Abmelden-Knopf: persönliche Einstellungen eines Tools hängen am Knopf `[data-seto]` (erscheint als «Meine Einstellungen» im Personen-Menü),
  Tool-Konfiguration ist ein normaler Reiter (z. B. «Vorlagen & Berechnung»), Firmenweites gehört in die Verwaltung.
  Weisse zweite Zeile nur für Werkzeuge der aktuellen Seite (Filter, Ansicht, Aktionen), nie für Navigation.
- Tool-Icons nur über `KG.toolIcon('pend', 26)`; Farbe = Palette Stufe 2. Mailassistent/Dokumentensuche haben kein eigenes Tool-Icon.

## Erklärfilme
- `anleitung-live-v1.html?f=zeit` spielt die echte Seite mit erfundenen Daten ab (`kg-film.js`), Drehbücher in `kg-filme.js`. Ohne Anmeldung, darum nie echte Namen.
- Spanisch/Englisch (nur Text, ohne Ton): Übersetzungen in `kg-filme-sprachen.js`, Schlüssel = deutscher Satz. Satz geändert → dort nachführen, `KG.filmFehlt()` muss leer sein.
- Ändern sich Knöpfe, Klassen oder Abläufe einer Seite mit Film: Drehbuch anpassen und den Film einmal ganz durchlaufen lassen. Alle Filme stehen unter «So geht's»: Handy Startseite › Menü, PC im Personen-Menü oben rechts; PC-Filme: `breit: true`; keine eigenen Hilfe-Knöpfe in den Tools.
- Stil aller Filme: `blase: true` = Text als Sprechblase beim Punkt, `stimme: 'Sulafat'` = Ton-Knopf. Kurze Sätze, ein Satz pro Sache. Sätze geändert → als Admin `film-stimme` mit `{ text: KG.filmSatz(t), stimme }` aufrufen und mit `aktion: 'pruefen'` zurückhören, sonst bleibt der Schritt stumm.

## Farben
Knechtgarten-Farbkonzept (Skill «knechtgarten-farbkonzept»): `#323E4E` Hauptfarbe, `#F5F7F9` Hintergrund,
`#8B9097` grau, Akzente sparsam `#D6E7F4` (hellblau) und `#D1DB5F` (grün). Im Code: `KG.grund`.
Für alles, was unterscheidbar sein muss (Tool-Icons, Pendenzen-Listen, Personen im Planer, Kategorien): nur `KG.palette`
(10 Familien × 5 Stufen), Planer-Teams aus `KG.planerTeams`, Schrift auf Farbe mit `KG.textAuf(hex)`. Keine eigenen Hex-Farben erfinden.

## Sprache
Deutsch (Schweiz, ss statt ß), kurze, klare Beschriftungen, Du-Form.
