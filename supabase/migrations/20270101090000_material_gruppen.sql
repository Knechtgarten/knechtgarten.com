-- Pflanzen & Material: ein freies Feld «Abmessungen», «Infos für die KI» pro Material, Stichworte und Regeln pro Gruppe.
-- Die Spalte details (steinlaenge, muster, material) geht in Abmessungen und Infos auf und bleibt leer stehen.
begin;
alter table public.material add column if not exists info text not null default '';
comment on column public.material.info is 'Infos für die KI (gehen an Anthropic und Google), nicht für Kunden. Interne Notizen stehen in notiz und gehen nie hinaus.';
update public.material m set groessen = (select array_agg('Höhe ' || regexp_replace(g, '\s*cm$', '') || ', Länge ' || (m.details->>'steinlaenge') order by i) from unnest(m.groessen) with ordinality x(g, i))
  where gruppe = 'mauer' and coalesce(details->>'steinlaenge', '') <> '' and cardinality(groessen) > 0 and not exists (select 1 from unnest(groessen) g where g ~* 'höhe');
update public.material set info = concat_ws('. ', nullif(info, ''), 'Verlegemuster: ' || nullif(details->>'muster', ''), 'Material: ' || nullif(details->>'material', '')), details = '{}'::jsonb where details <> '{}'::jsonb;
insert into public.app_einstellung(schluessel, wert) values ('material_gruppen', jsonb_build_object(
  'mauer', jsonb_build_object('klaeren', jsonb_build_array('Mauertyp','Schichthöhe','Mauerkrone','Fugen','Mauerenden','Übergang zum Belag'), 'regeln', 'Belag oder Holzdeck hinter der Mauer: mit Abdeckplatte, 5 cm dick, 3 cm Überstand. Kies, Pflanzen oder Rasen dahinter: ohne Abdeckplatte, die Steine laufen wild aus.'),
  'belag', jsonb_build_object('klaeren', jsonb_build_array('Plattenformat','Verlegemuster','Fugen','Randabschluss','Übergang zu Rasen und Haus'), 'regeln', ''),
  'kies', jsonb_build_object('klaeren', jsonb_build_array('Körnung','Farbe','Einfassung'), 'regeln', ''),
  'gefaess', jsonb_build_object('klaeren', jsonb_build_array('Grösse','Material','Farbe','Bepflanzung'), 'regeln', ''),
  'moebel', jsonb_build_object('klaeren', jsonb_build_array('Grösse','Material','Farbe'), 'regeln', ''),
  'leuchte', jsonb_build_object('klaeren', jsonb_build_array('Grösse','Material','Lichtfarbe'), 'regeln', ''))::text) on conflict (schluessel) do nothing;
commit;
