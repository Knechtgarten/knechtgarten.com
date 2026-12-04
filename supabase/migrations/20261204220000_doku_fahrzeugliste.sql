-- Doku-Tools: Fahrzeugliste (Ordner «Fuhrpark»), liest Maschinen › Fahrzeuge (Stefan 2026-12-04)
do $$
declare o uuid;
begin
  select id into o from doku_ordner where name = 'Fuhrpark' limit 1;
  if o is null then
    insert into doku_ordner (name, farbe, sortierung) values ('Fuhrpark', 'blau', (select coalesce(max(sortierung), 0) + 1 from doku_ordner)) returning id into o;
  end if;
  if not exists (select 1 from doku_vorlage where schluessel = 'fahrzeuge') then
    insert into doku_vorlage (ordner_id, schluessel, name, beschreibung, html, sortierung, art, einstellungen)
    values (o, 'fahrzeuge', 'Fahrzeugliste', 'Alle Fahrzeuge mit Fahrer und Service', '', 1, 'liste', '{}'::jsonb);
  end if;
end $$;

-- Patrik: voller Name für Listen und Dokumente
update benutzer set name_dokumente = 'Patrick Wüthrich' where id in (select id from benutzer where anzeigename = 'Patrik' and name_dokumente is null);
