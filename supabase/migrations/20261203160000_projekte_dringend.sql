-- Mein Board: Kachel «Projekte» (2026-12-03) – zeigt pro Kunde nur die dringenden Punkte (rot/gelb) meiner laufenden Projekte.
-- Inhalt kommt aus den Projekt-Kacheln (keine Kopie); die Liste selbst wird beim ersten Öffnen von Mein Board angelegt.
insert into public.pendenz_art (id, titel, icon, farbe, sortierung, funktion, aktiv)
values ('projekte_dringend', 'Projekte', 'plan', '#5F8A6B', 26, true, true) on conflict (id) do nothing;
