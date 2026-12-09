-- Korrektur zu einem Tag eines schon visierten Monats (2026-12-10): verbucht im laufenden Monat (datum), bezieht sich auf bezug_datum
alter table public.zeit_korrektur add column if not exists bezug_datum date;
