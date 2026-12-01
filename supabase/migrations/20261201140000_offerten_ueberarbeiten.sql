-- Offerten-Board: neue Liste «Überarbeiten» (nach «Nachfassen»), 2026-12-01
insert into pendenz_art (id, titel, icon, farbe, sortierung, funktion)
values ('of_ueberarbeiten', 'Überarbeiten', 'stift', '#5C3F94', 215, true)
on conflict (id) do nothing;

insert into pendenz_liste (board_id, art_id, titel, bereich, x, y, breite)
select b.id, 'of_ueberarbeiten', 'Überarbeiten', 'mitte', 365, 20, 210
from pendenz_board b
where b.typ = 'offerten'
  and not exists (select 1 from pendenz_liste l where l.board_id = b.id and l.art_id = 'of_ueberarbeiten');
