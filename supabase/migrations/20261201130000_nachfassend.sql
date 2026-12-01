-- Offerten-Liste «Nachgefasst» heisst neu «Nachfassend» (2026-12-01, bereits eingespielt)
update pendenz_art set titel = 'Nachfassend' where id = 'of_nachgefasst';
update pendenz_liste set titel = 'Nachfassend' where art_id = 'of_nachgefasst' and titel = 'Nachgefasst';
