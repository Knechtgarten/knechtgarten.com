-- Kontakte › Mitarbeitende (2026-12-15): Archivieren. Massgebend ist planer_person (aktiv/archiviert_am, gleich wie Gruppe «Archiv» im Planer);
-- benutzer.archiviert_am nur für Personen ohne Planer-Zeile.
alter table public.benutzer add column if not exists archiviert_am date;
