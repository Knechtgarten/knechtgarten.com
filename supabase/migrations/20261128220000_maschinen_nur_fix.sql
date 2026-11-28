-- Maschinenplanung nur noch fix (2026-11-28): vorläufige Typ-Reservierungen (Testeinträge) löschen.
delete from public.planer_ressource_einsatz where typ_eintrag_id is not null and ressource_id is null;
select count(*) rest_typ from public.planer_ressource_einsatz where typ_eintrag_id is not null;
