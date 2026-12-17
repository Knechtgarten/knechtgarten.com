-- Sprache der Erklärfilme und der Anleitung nach dem Login-Link (leer = Deutsch), Wahl in Kontakte › Mitarbeitende › Login & Rolle
alter table public.benutzer add column if not exists film_sprache text check (film_sprache in ('es', 'en'));
