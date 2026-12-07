-- Drive-Umbau abgeschlossen (2026-12-07): Hilfstabellen und Umbau-RPCs der Etappen 1–5 löschen.
-- Bleibt: kunde_ordner, kunde.drive_laufend, drive_laufend_melden/-trigger (Etappe 6, «1 Laufende Projekte»).
-- Protokoll drive_umzug_log vorher als CSV gesichert (nur lokal, nicht im Repo, enthält Kundennamen).
drop function if exists drive_umbau_liste();
drop function if exists drive_umbau_vorschau();
drop table if exists drive_beleghit, drive_bestand, drive_bewert, drive_doppelt, drive_eb_aktiv, drive_eb_dok, drive_einheit, drive_einheit_k,
  drive_entscheid, drive_fix, drive_ko_sicherung, drive_kordner, drive_kplan, drive_ordner_echte, drive_plan, drive_umzug_log, drive_unter_map,
  drive_vorschlag, drive_ziel, drive_zuord;
