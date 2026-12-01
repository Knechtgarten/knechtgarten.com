-- Zusage ohne Pendenzen (2026-12-01): «Zugesagt» im Offertentool legt den Auftrag direkt in den Arbeitsvorrat des Planers.
-- Die angehakten Offerten und die Zusatzzeit hängen neu am Vorrat bzw. am Planer-Balken (Bauprogramm liest dort), nicht mehr an einer Pendenz.
alter table planer_vorrat  add column if not exists offerte_ids uuid[] null, add column if not exists easybill_nr text[] null,
                           add column if not exists zusatz_tage numeric null, add column if not exists zusatz_text text null;
alter table planer_einsatz add column if not exists offerte_ids uuid[] null, add column if not exists easybill_nr text[] null,
                           add column if not exists zusatz_tage numeric null, add column if not exists zusatz_text text null;

-- Pendenzen: «Zugesagt» ist eine normale Liste im Offerten-Board; offene Zusagen aus Büro-Board «Planung» dorthin
update pendenz p set liste_id = z.id, gruppe_id = null
from pendenz_liste pl, pendenz_liste z, pendenz_board b
where pl.id = p.liste_id and pl.rolle = 'planung' and p.offerte_status = 'zugesagt' and not p.erledigt
  and z.art_id = 'of_zugesagt' and z.board_id = b.id and b.typ = 'offerten';
