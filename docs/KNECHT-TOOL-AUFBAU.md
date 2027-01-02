# Knecht-Tool – Aufbau, Eckpunkte, Neustart

Stand: 19.12.2026. Diese Datei beschreibt das ganze Knecht-Tool so, dass man es auf einem neuen PC (oder mit einer neuen Claude-Sitzung) sofort wieder versteht.
Sie enthält bewusst **keine Kunden-, Personen- oder Geheimdaten**. Die Detailnotizen (Entscheide, offene Punkte pro Tool) liegen im geteilten Drive unter `15_KI-EDV/Claude-Wissen/notizen/` (siehe Abschnitt «Neuer PC»).

Die verbindlichen Arbeitsregeln (Icons, Knöpfe, Farben, Sprache, Filme) stehen in [`CLAUDE.md`](../CLAUDE.md).

---

## 1. Grundaufbau

| Teil | Was | Wo |
|---|---|---|
| Seiten | Jede Seite ist **eine HTML-Datei** mit eingebettetem JS/CSS, kein Build-Schritt | `app/*.html` |
| Gemeinsame Skripte | Stil, Icons, Leiste, Rechte, Zeitlogik usw. | `app/kg-*.js` |
| Datenbank + Login | Supabase (Postgres, Auth, Storage, Edge Functions, Cron) | Projekt `oalapdxinqlnzwxhyuzy` |
| Server-Funktionen | Deno/TypeScript, eine pro Ordner | `supabase/functions/` |
| Datenbank-Änderungen | SQL-Migrationen, Dateiname = Datum | `supabase/migrations/` |
| Code-Ablage | GitHub `Knechtgarten/knechtgarten.com`, Branch `main` | dieser Ordner (liegt im geteilten Drive) |
| Webserver | Hostinger, Domain `knechtgarten.com` | – |
| Browser-Erweiterung «Knechtgarten» | KI-Suche, Kürzel, eBau-Ausfüllen, Shop-Warenkorb | `extension/`, Zips im Hauptordner |

**Deploy:** Push auf `main` → GitHub-Action `.github/workflows/sync-hostinger-deploy-branch.yml` spiegelt `app/` in den Branch `hostinger-deploy` → Hostinger holt diesen Branch. Nur `app/` landet auf dem Webserver.
Hostinger-Cache zeigt manchmal noch die alte Version → Versionsnummer im Script-Tag erhöhen (`kg-stil.js?v=…`).

**Edge Functions deployen:** `./tools/supabase-cli/supabase.exe functions deploy <name> --use-api`
**SQL ausführen:** `./tools/supabase-cli/supabase.exe db query --linked -f datei.sql` (bzw. `"…"` direkt)
**Lokale Vorschau:** `tools/app-server.ps1` → `http://localhost:8766` (ohne Login, nur zum Testen von Aufbau/Syntax).

---

## 2. Die Tools (Haupttools aus `KG.tools` in `kg-stil.js`)

| Tool | Hauptseite | Zweck |
|---|---|---|
| Startseite | `index.html` | Kacheln «Meine/Weitere Tools», Handy-Start |
| Offertentool | `tool-start-live-v1.html` | Offerten erfassen (Tool A, Typen Allgemein/Formel/Easy/KI), Vorlagen & Berechnung (Tool B), Export nach Easybill |
| Artikelstamm | `tool-c-live-v1.html` | Artikel, Preise, Lieferanten, KI-Import, Preisabgleich |
| Kontakte | `tool-d-kunden-live-v1.html` | Kunden, Lieferanten, Mitarbeitende, Pflegekarte, Objekte, Anlagen, Fotos, Dokumente. Kundenkachel «Pläne» = Gartenpläne aus dem Tool Pläne + PDF aus «03-Pläne», «Bewilligung» = Baugesuche; «Neu» öffnet das Tool mit `?neu=<Kunde>`. Notiz am Kontakt: `kunde.notiz`, bei Lieferanten `easybill_lieferant.notiz` bzw. `lieferant.notiz` über `lieferant_notiz_setzen` (nicht in Easybill) |
| Zeit | Handy `zeit-live-v1.html`, PC Planer `?zeit=1` + `zeit-personal-live-v1.html` | Zeiterfassung, Monatsabschluss, Zeitkonto |
| Pendenzen | `pendenzen-live-v1.html` (Handy `pendenzen-app.html`) | Boards/Listen/Pendenzen, Offerten-Board, Projekte, Mails (Nachfassen, Preisanfrage, Offerte zustellen) |
| Einsatzplaner | `einsatzplaner-live-v1.html` | Planer (Ersatz Tom's Planner), Bauprogramm, Platz reservieren (Pflege), Handy-Kalender `kalender-live-v1.html`, «Heute» `heute-live-v1.html` |
| Nachschlagewerk | `wissen-live-v1.html` | Wissen, Produkte, Anleitungen, KI-Antworten |
| Maschinen | `maschinen-live-v1.html` | Inventar (gleiche Daten wie Nachschlagewerk, art `geraet`), QR, Service |
| Werkzeuge | `werkzeuge-live-v1.html` | Rechner (Pool-Chemie, Volumen, Kies, Stahl, Gefälle …) |
| Pool-Konfigurator | `pool-konfigurator-live-v1.html` | Becken planen, Kundenblatt, Elektriker-Blatt |
| Bewilligung (früher Pläne & Bewilligungen) | `bewilligungen-live-v1.html` | Geodaten, Baugesuch, eBau via Erweiterung |
| Pläne (früher Prüfplan) | `pruefplan-live-v1.html`, `pruefplan.js` (Oberfläche), `-kern` (Daten, Rechnen, Höhen), `-plan` (von oben), `-3d` (räumlich, Schnitt), `-bestand` (Punktwolken, Fotos), `-scan` (Gartenscan als Bestand), `-ecken` (Ecken und Kanten ziehen), `-masse`, `-skizze`, `-frage` (Frag Claude, Rückfragen zur Skizze), `-zeichnen` (Elemente: Flächen, Mauern, Pool, Treppe von Hand), `-pflanzen` (Bäume und Sträucher, Grenzabstände), `-objekte` (Grill, Möbel, Leuchten, Hecken; Liste `daten.O`, neue Art = Eintrag in `OBL` + Zeichen + 3D-Form + Werkzeug in `garten-frage`), `-material` (Material und Grösse pro Fläche und Mauer aus «Pflanzen & Material»: `f.m`, `f.mg`; zeichnet Steine und Platten massstäblich im 3D), `-foto` (Knopf «Foto»: Ausschnitt im 3D-Rahmen + Materialfotos → fotoähnliches Bild über Edge Function `kundenbild`, Google Nano Banana; Liste `daten.bilder`; im Foto einkreisen und nur dort ändern, ausserhalb bleibt das alte Foto stehen; Vorlage absichtlich ohne Muster; nie Namen von Kunden oder Flächen mitschicken), `-fragen` («Noch zu klären» links beim Chat: Claude prüft über Edge Function `garten-klaeren` Plan, Material und Regeln der Gruppe und fragt den Rest auf einmal; Antworten am Teil `x.kl`; Mauerkrone zusätzlich fest in `f.kat.krone`, Abdeckplatte `f.ap`, weil das 3D sie zeichnet), `-handy` (am Handy nur ansehen, messen, Fotos; speichert dort nur die Fotoliste, der PC holt neue Fotos vor dem Speichern) | Ein Gartenmodell in zwei Ansichten: von oben (Flächen, Höhenpfeile, Vermassung) und räumlich (drehen, Schnitt, messen). Höhenpfeil = Sprung (Absatz) oder Gefälle (gleichmässig, in cm oder Prozent; «2%» fällt in Pfeilrichtung); Punkte in einem Höhenbereich wandern mit ihm mit, ausser mit Schloss. Neue Flächen und Mauern: Ecken und Kanten direkt ziehen, rasten an Nachbarn ein, gemeinsame Ecken gehen mit; Bestand bleibt fix. Bäume und Sträucher (`daten.B`) mit Krone, Höhe und Grenzabstand Kanton Bern (EG ZGB Art. 79l), rot bei Unterschreitung; Treppen schlagen die Anzahl Tritte aus dem Höhenunterschied vor. Skizze hochladen, KI liest sie (Edge Function `skizze-lesen`, Claude). «Frag Claude»: mit Stift oder Leuchtstift in den Plan zeichnen, Wunsch schreiben oder sprechen, Vorschlag im Modell übernehmen oder verwerfen (Edge Function `garten-frage`; geschickt werden nur Masse, Höhen und Namen der Teile, gespeichert wird erst beim Übernehmen). Punktwolken PLY/LAS/LAZ/XYZ und Fotos im privaten Speicher `pruef-plan`. Gelände und Dachhöhen von swisstopo. Nur Administrator; Tabelle `pruef_plan` |
| Gartenscan (Kachel beim Kunden, kein eigenes Tool) | `kunde-scan.js` (Kachel in Kontakte), `gartenscan-live-v1.html` + `gartenscan.js` (nur 3D-Ansicht `?scan=ID`), `kg-scan.js` (3D-Ansicht, Spark/three als ES-Modul) | Film vom Garten (360-Grad-Kamera) auf splat-3d.com hochladen (nur dort erlaubt), die Kachel hängt den neuen Scan selber an → Splat3D rechnet das fotorealistische 3D → Massstab über drei Klicks am Haus, Messen. Liegt beim Kunden, «Pläne» zeigt es unter Bestand. Tabelle `garten_scan`, privater Speicher `garten-scan`, Function `gartenscan` (ohne JWT-Prüfung wegen Rückmeldung von Splat3D, prüft Login bzw. Signatur selber). An Splat3D gehen nie Kundennamen |
| Pflanzen & Material | `material-live-v1.html`, `material.js`, `kg-abmessung.js` (liest Höhe, Länge, Breite aus freiem Text, auch für «Pläne») | Reiter «Gruppen»: pro Gruppe Stichworte «Zu klären» und Regeln (`app_einstellung` «material_gruppen»). Materialien (Gruppe, ein freies Feld «Abmessungen», «Infos für die KI», mehrere Fotos mit Quelle, Farbtöne aus dem Foto) und Zusammenstellungen pro Kunde mit PDF «Materialkonzept». Tabellen `material`, `kunde_auswahl`, privater Speicher `material` (Büro + Administrator per RLS, Seite vorerst nur Administrator). Farben fürs 3D: im Foto auf das Material tippen. Material, das in einem Plan oder einer Zusammenstellung steckt, wird beim Löschen nur archiviert. Pflanzen folgen |
| Doku-Tools | `doku-live-v1.html` | Dokumente aus Vorlagen, Listen (Foto-, Geburtstags-, Fahrzeugliste) |
| Umfragen | `umfragen-live-v1.html` | Kleider, Essen, Ausflug, Bildungsbericht |
| Sicherheit | `sicherheit-live-v1.html` | Notfall, Unfall melden, Kurse, Maschinen-QR |
| QR-Bestellung | `qr-bestellung-live-v1.html` | Bestellen per Lager-Kleber |
| Einstellungen | `einstellungen-uebersicht-live-v1.html` | Verwaltung, Rechte, Mailvorlagen, Etiketten, Zoll, Handy-Ansichten |

Weitere Seiten: `anleitung-live-v1.html` (Erklärfilme), `einrichten.html` (persönlicher WhatsApp-Login), `zugang.html`, `versand-live-v1.html`, QR-Zielseiten (`artikel-qr`, `maschine-qr`, `plan-qr`, `sdb-qr`).

**Fotos am Handy** (`fotos-live-v1.html`): Kamera direkt offen, Kategorie Vorher · Baustelle · Fertig (Start: Büro/Admin = Vorher, alle anderen = Baustelle). Jedes Foto geht an zwei Orte: Kachel «Fotos» (`pflege_foto`) und Drive über die Function `fotos` (20-Fotos Situation vorher, 21-Fotos Bauablauf, 22-Fotos Fertiggestellt). Ohne Netz wartet es auf dem Handy. Uploads in der Kachel gehen nur in die Kachel.

### Gemeinsame Skripte (Auswahl)
- `kg-stil.js` – Pflicht auf jeder Seite: Icons (`KG.icon`), Knöpfe, Leiste/Tool-Umschalter, Palette, Telefonliste (`KG.telefone`), Notizfeld, Testphase-Sperre.
- `kg-pw-schutz.js` – Pflicht: hält Passwort-Manager fern.
- `kg-rechte.js` – wer darf was (Gruppen).
- `kg-zeit.js`, `kg-zeitkonto.js` – Zeitregeln und Saldo.
- `kg-platz.js`, `kg-pflege.js` – Pflege-Planung, Ziehen-Regeln im Planer.
- `kg-kunde.js`, `kg-kundenordner.js` – Kunde/Adresse/Objekte, Drive-Kundenordner.
- `kg-film.js`, `kg-filme.js`, `kg-filme-sprachen.js` – Erklärfilme. Film `foto` nutzt eine Schein-Kamera (`film.kamera`), nie die echte.
- `kg-nachfassen.js`, `kg-offertmail.js` – Mailtexte für Pendenzen.
- `kg-verlauf.js` – Zurück/Vorwärts (Tabelle `verlauf`).
- `kg-bewaesserung.js` – Bewässerungsplan PDF/Excel.

---

## 3. Anbindungen

| Dienst | Wofür | Wie |
|---|---|---|
| **Easybill** | Kunden, Angebote, Rechnungen | Functions `easybill-*`, `pflege-easybill`; Abgleich 4× täglich (Cron). Seit 2.12.2026 führt **unser Tool** die Adressen (Tool → Easybill), der Nachtabgleich überschreibt nicht. Kunden nie per SQL anlegen. |
| **Google** (Workspace) | Gmail-Entwürfe, Drive-Kundenordner, Kalender, Sheets, Login fürs Büro | Functions `gmail-entwurf`, `drive-ablage`, `doku-google`, `google-ki`, `google-konten`, `pendenzen-kalender`. Es werden **nur Entwürfe** erstellt, nie Mails gesendet. |
| **Anthropic (Claude)** | KI-Offerte, Wissen-Antworten, Artikel-Import, Diktat, Mail-Assistent | `ANTHROPIC_API_KEY` in Supabase-Secrets |
| Gemini | Sprachausgabe der Erklärfilme (`film-stimme`) | `GEMINI_API_KEY` |
| Splat3D | Gartenscan: Film in 3D umrechnen (`gartenscan`) | `SPLAT3D_API_KEY` |
| Google Maps | Distanzen, Geocoding | `distance-matrix`, `pflege-geocode` |
| Rohnertec | Bewässerungssteuerungen auslesen | `pflege-rohnertec` |
| Zoll (Passar/BAZG) + PEAX | eVV-MWST an Spediteur-Rechnungen | `zoll` |
| Geodaten Kanton Bern / eBau | Bewilligungen | `geodaten`, `baureglement`, Erweiterung |

Geheimnisse (API-Schlüssel, Passwörter) liegen **nur** in Supabase › Edge Functions › Secrets und werden nie in den Code geschrieben. Namen der Secrets: `ANTHROPIC_API_KEY`, `SPLAT3D_API_KEY`, `EASYBILL_API_KEY`, `EASYBILL_EMAIL`, `EASYBILL_ABGLEICH_TOKEN`, `GEMINI_API_KEY`, `GOOGLE_AGENT_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_MAPS_API_KEY`, `ROHNERTEC_EMAIL/PASSWORD` (+ Supabase-eigene).

### Automatische Abläufe (pg_cron)
| Job | Wann | Was |
|---|---|---|
| `easybill-abgleich-nacht` | 01, 06, 11, 16 Uhr | Easybill → Tool abgleichen |
| `pendenzen-mail`, `pendenzen-kalender` | alle 2 Min. | Erinnerungen, Kalender |
| `projekt-prio` | 04 Uhr | Prioritäten Projekte |
| `verlauf_aufraeumen` | 03:15 | alten Verlauf löschen |
| `zoll-mail`, `zoll-passar` | alle 5 Min. / 2 Std. | Zoll-Abwicklung |
| `testphase-ende*`, `testphase-fotos` | 10./11.1.2027 | Übungsdaten löschen (einmalig) |

---

## 4. Datenbank – wichtigste Bereiche (249 Tabellen in `public`)

- **Benutzer & Rechte:** `benutzer`, Gruppen/Rechte (`kg-rechte.js`), `benutzer_google`, `app_einstellung` (firmenweite Einstellungen als JSON, z. B. Mailvorlagen).
- **Kunden:** `kunde` (Adresse, `kontaktdaten` mit `telefone`/`emails`), `kunde_objekt`, `kunde_beziehung`, `kunde_anlage`, `kunde_adresse_verlauf`, `lieferant`.
- **Offerten:** Arbeitsschritt › Teilschritt › Auswahlfeld › Option (Vorlagen in Tool B), Offerten mit Status ohne/Bestätigt/Zugesagt/Abgelehnt, `mwst_satz`, `easy_vorlage*`, `transport_werk`.
- **Artikel:** Artikelstamm mit EP/Marge/VP (DB-Trigger rechnet VP), Preisverlauf.
- **Planer:** `planer_*` (Einsätze, Teams, Absenzen), Pflegeslots/Reservationen, `verlauf`.
- **Pflege:** Pflegekarte (eine Tabelle, 3 Kategorien), Bewässerungsplan, Fotos.
- **Zeit:** Zeiteinträge, Zeitkonto, Monatsabschluss.
- **Pendenzen:** `pendenz_board`, `pendenz_liste`, `pendenz`, `pendenz_punkt` (Checklisten, Preisanfragen mit `lieferant_id`/`angefragt_am`).
- **Wissen/Maschinen:** Kategorien, Einträge, `wissen_exemplar`, Service.

Alte, gelöschte Tabellen (Aufräumen 19.12.2026) liegen als JSON-Export im Drive unter `15_KI-EDV/Datenbank-Archiv/`. Alte Dateien (Erweiterungs-Zips usw.) im Unterordner `Archiv/` (nicht im Git).

Regeln: Sicherungstabellen (`create table … as`) sofort mit RLS. Personendaten (AHV usw.) nur in der Datenbank, nie im Git.

---

## 5. Wichtige Entscheide und Regeln (Kurzfassung)

- Alles in einer Claude-Sitzung, keine Neben-Sitzungen von sich aus.
- Nach jeder fertigen Änderung sofort committen und pushen; SQL selbst ausführen und live prüfen.
- Bei UX-Fragen zuerst Vorschlag als Text, dann umsetzen.
- Icons nur aus `kg-stil.js`, keine Emoji, Farben nur aus `KG.palette` / Knechtgarten-Farben.
- Mitarbeitende draussen melden sich per persönlichem WhatsApp-Link an (einmal, 7 Tage), ohne Passwort/Google. Büro mit Passwort bzw. Google.
- Vorarbeiter = draussen, bearbeiten keine Offerten. Büro = Projektleiter.
- «Baustelle» umfasst immer auch Pflege-Einsätze.
- Kundendaten am Handy nur lesen; Ändern (Pflegekarte, Fotos löschen) im Browser am PC.
- Offerten am Handy nur ansehen, für alle inkl. Büro und Admin (Liste nach Kunden → Blatt wie ein PDF, `handyans` in `tool-start-live-v1.html` und `tool-a-live-v1.html`).
- Erklärfilme spielen die echte Seite mit erfundenen Daten ab, nie echte Namen.
- Testphase bis 10.1.2027, Live-Start 11.1.2027. Danach aufräumen: Testphase-Cron/Kachel, Ausnahmen `testphase_frei`, Sperre.

---

## 6. Neuer PC – so geht's weiter

1. **Google Drive für Desktop** installieren und mit dem Firmenkonto anmelden. Der geteilte Ordner muss wieder unter `G:\Geteilte Ablagen\…` erscheinen (gleicher Laufwerksbuchstabe, sonst findet Claude seine Notizen nicht).
2. **Git** installieren. Der Code liegt schon im Drive-Ordner; zur Sicherheit auch auf GitHub (`Knechtgarten/knechtgarten.com`).
3. **Claude Code / Claude-Desktop-App** installieren und anmelden.
4. **Notizen zurückholen:** den Inhalt von `G:\Geteilte Ablagen\15_KI-EDV\Claude-Wissen\notizen\` kopieren nach
   `C:\Users\<Benutzer>\.claude\projects\G--Geteilte-Ablagen-15-KI-EDV-Apps--Tools-Offertentool-2027-2\memory\`
   (Ordner anlegen, falls er fehlt). Den Ordnernamen genau so schreiben.
5. **Supabase-CLI** nach `tools/supabase-cli/` legen (wird nicht im Git gespeichert), dann einmal `supabase login` und `supabase link --project-ref oalapdxinqlnzwxhyuzy` (Zugang gibt der Inhaber selbst ein).
6. **Täglichen Abgleich wieder einrichten** (Windows-Aufgabe «Claude-Wissen sichern», kopiert die Notizen täglich ins Drive). Claude kann das auf Zuruf wieder anlegen.
7. In Claude Code den Projektordner öffnen und sagen: «Lies `docs/KNECHT-TOOL-AUFBAU.md` und deine Notizen.» Danach ist das Wissen wieder da.

Was **nicht** verloren geht, auch ohne diese Schritte: Code (GitHub + Drive), Datenbank und Funktionen (Supabase), Webseite (Hostinger). Was nur auf dem PC liegt: Claudes Notizen (darum die tägliche Sicherung) und die Chatverläufe (Sicherung vom 27.12.2026 unter `Claude-Wissen/Chatverlaeufe/`, Zurückspielen siehe `LIESMICH.md` dort).

## Temporäre und Schnupperlernende (Stand 31.12.2026)
- DB-Funktion `ist_extern()` = Gruppe `temp` oder `schnupper`. Zusätzliche (restriktive) RLS-Regeln `…_nicht_extern` sperren für sie Kunden, Lieferanten, Easybill, Offerten-Nebentabellen, Dokumente, fremde Fotos und Pendenzen. Easybill-Funktionen prüfen es mit `_shared/nicht-extern.ts`.
- Name und Adresse kommen über `kunde_adressen()` (Schnupperlernende nur eigene Baustellen). Im Code immer `(await KG.kundeLesen(sb)).select(…)`, wenn eine Seite auch für Temporäre ist; `KG.istExtern()` = eingeschränkte Ansicht. Neue Tabelle mit Kundendaten → dieselbe Regel ergänzen.
- Führerausweis: `benutzer.fahrausweis_b/_be`, Scans im privaten Speicher `ausweise/<benutzer-id>/` (nur Büro und Administrator). PC: Kachel «Adresse & Kontakt», Handy: Kontakte › Mitarbeiter. Übersicht in den Auswertungen der Mitarbeitenden.
