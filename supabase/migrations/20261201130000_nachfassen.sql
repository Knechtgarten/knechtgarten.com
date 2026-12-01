-- Offerten-Liste «Nachgefasst» heisst neu «Nachfassen» (2026-12-01, bereits eingespielt)
update pendenz_art set titel = 'Nachfassen' where id = 'of_nachgefasst';
update pendenz_liste set titel = 'Nachfassen' where art_id = 'of_nachgefasst' and titel = 'Nachgefasst';
