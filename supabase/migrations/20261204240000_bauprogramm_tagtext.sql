-- Bauprogramm: Programm-Text pro Tag direkt in der Zelle ändern (Stefan 2026-12-04)
--   tagtext: eine Zeile pro Arbeitstag des Felds (wie mat/sub/notiz), leere Zeile = Originaltext (Teilschritt/Arbeitsschritt)
alter table public.bauprogramm_block add column if not exists tagtext text;
