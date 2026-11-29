-- Fahrzeugplanung: Zeile «Magazin» unter dem Büro (Wagen bleibt im Magazin / Magazin-Arbeiten). (2026-11-29)
-- aktiv = false + zusatz 'fz-magazin': alle anderen Tools blenden sie aus; der Planer zeigt sie nur in «Fahrzeuge › Planen».
insert into planer_person (name, gruppe_id, zusatz, aktiv, sortierung, ist_ablage)
select 'Magazin', g.id, 'fz-magazin', false, 9999, false from planer_gruppe g
where g.name = 'Büro' and not exists (select 1 from planer_person where zusatz = 'fz-magazin')
returning id, name, gruppe_id;
