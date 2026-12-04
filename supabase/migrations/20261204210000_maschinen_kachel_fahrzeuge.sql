-- Maschinen-Tool: eigene Kachel «Fahrzeuge», jedes Fahrzeug einzeln (Stefan 2026-12-04)
--   wissen_kategorie.einzeln: Kachel zeigt jedes Stück (Exemplar) als eigene Zeile «Nummer · Modell · Fahrer»
--   Daten bleiben pro Typ zusammen (Handbuch, Service gemeinsam), nur die Anzeige ist pro Fahrzeug.

alter table public.wissen_kategorie add column if not exists einzeln boolean not null default false;

do $$
declare k_alt uuid; k_neu uuid;
begin
  select id into k_alt from wissen_kategorie where name in ('Maschinen & Fahrzeuge', 'Maschinen') and art = 'geraet' order by sortierung limit 1;
  select id into k_neu from wissen_kategorie where name = 'Fahrzeuge' and art = 'geraet' limit 1;
  if k_neu is null then
    insert into wissen_kategorie (name, sortierung, qr_abschnitte, mit_service, abschnitt_reihe, normal_aus, qr_aus, offen_pc, offen_handy, art, bausteine, infos_titel, felder, thema_id, einzeln)
    select 'Fahrzeuge', sortierung, qr_abschnitte, mit_service, abschnitt_reihe, normal_aus, qr_aus, offen_pc, offen_handy, art, bausteine, infos_titel, felder, thema_id, true
    from wissen_kategorie where id = k_alt returning id into k_neu;
    -- Fahrzeuge gleich nach den Maschinen
    update wissen_kategorie set sortierung = sortierung + 1 where art = 'geraet' and id <> k_neu and id <> k_alt
      and sortierung > (select sortierung from wissen_kategorie where id = k_alt);
    update wissen_kategorie set sortierung = (select sortierung from wissen_kategorie where id = k_alt) + 1 where id = k_neu;
  end if;
  update wissen_eintrag set kategorie_id = k_neu
    where kategorie_id = k_alt and geraeteart in ('Lieferwagen', 'Personenwagen');
  update wissen_kategorie set name = 'Maschinen' where id = k_alt and name = 'Maschinen & Fahrzeuge';
end $$;

-- Kennzeichen und Fahrer gehören ins Stück, nicht in den Titel
update wissen_eintrag set titel = 'VW Caddy', untertitel = null where id = '076fb405-34fb-4480-94ef-313cd63d6d80' and titel = 'VW Caddy BE-668658';
update wissen_eintrag set titel = 'Service-Bus', untertitel = 'Fiat Talento' where id = 'e368be74-051b-42ef-93f5-d49f1c2f0607' and titel = 'Service-Bus BE-759185';
update wissen_exemplar set steckbrief = '[{"label":"Marke / Modell","wert":"VW Caddy"}]'::jsonb || coalesce(steckbrief, '[]'::jsonb)
  where id = '910b69ef-f0bb-4af3-b9be-e9348c21215a' and not coalesce(steckbrief, '[]'::jsonb) @> '[{"label":"Marke / Modell"}]';
update wissen_exemplar set steckbrief = '[{"label":"Marke / Modell","wert":"Fiat Talento"}]'::jsonb || coalesce(steckbrief, '[]'::jsonb)
  where id = '4678d92d-5450-4718-92da-3bfc79afc377' and not coalesce(steckbrief, '[]'::jsonb) @> '[{"label":"Marke / Modell"}]';
