-- Mein Board: Kachel «Garantie und Nachbetreuung» (2026-12-04) – zeigt die offenen Punkte dieses Projekt-Schritts aus allen eigenen Projekten
-- (auch abgeschlossenen) und eigene Einträge mit Kunde
insert into public.pendenz_art (id, titel, icon, farbe, funktion, aktiv, sortierung)
values ('garantie', 'Garantie und Nachbetreuung', 'schild', '#3F7D3F', true, true, 27)
on conflict (id) do nothing;
