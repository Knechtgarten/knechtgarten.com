-- Offerten-Board › Nachfassen: zwei Gruppen «Noch offen» / «Nachgefasst» (2026-12-16)
-- Gilt als nachgefasst, solange nachgefasst_am nach liste_seit liegt (kommt die Karte später neu in die Liste, ist sie wieder offen).
alter table pendenz add column if not exists nachgefasst_am timestamptz;
alter table pendenz add column if not exists nachgefasst_art text check (nachgefasst_art in ('mail', 'telefon'));
