-- Projekte: Schritt «Nachbetreuung» heisst «Garantie und Nachbetreuung» (Stefan 2026-12-04)
update public.projekt_einstellung pe set vorlage = (
  select jsonb_agg(case when x.e->>'t' = 'Nachbetreuung' then jsonb_set(x.e, '{t}', '"Garantie und Nachbetreuung"') else x.e end order by x.o)
  from jsonb_array_elements(pe.vorlage) with ordinality x(e, o))
where pe.id = 1;
update public.pendenz_gruppe set titel = 'Garantie und Nachbetreuung'
where titel = 'Nachbetreuung' and liste_id in (select id from public.pendenz_liste where art_id = 'projekt');
