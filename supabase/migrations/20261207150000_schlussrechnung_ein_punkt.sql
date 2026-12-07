-- Schlussrechnung als ein Punkt (Stefan 2026-12-07): «Schlussrechnung erstellt und versendet» (Schlüssel sr_erstellt,
-- Termin 5 T nach Bauende bleibt). sr_versendet fällt weg – in der Vorlage und in den bestehenden Projekten.
update projekt_einstellung set vorlage = (
  select jsonb_agg(case when e->>'t' = 'Schlussrechnung'
    then jsonb_build_object('t', 'Schlussrechnung', 'p', jsonb_build_array(jsonb_build_object('k', 'sr_erstellt', 't', 'Schlussrechnung erstellt und versendet', 'r', jsonb_build_object('nach', 'planer_ende', 'tage', 5))))
    else e end order by o)
  from jsonb_array_elements(vorlage) with ordinality x(e, o))
where id = 1;

-- bestehende Projekte: «versendet» abgehakt → zusammengelegter Punkt gilt als erledigt
update pendenz e set erledigt = true, erledigt_am = coalesce(e.erledigt_am, v.erledigt_am), erledigt_von = coalesce(e.erledigt_von, v.erledigt_von)
from pendenz v where v.liste_id = e.liste_id and v.projekt_punkt = 'sr_versendet' and v.erledigt and e.projekt_punkt = 'sr_erstellt' and not e.erledigt;
update pendenz set titel = 'Schlussrechnung erstellt und versendet' where projekt_punkt = 'sr_erstellt';
delete from pendenz where projekt_punkt = 'sr_versendet';
