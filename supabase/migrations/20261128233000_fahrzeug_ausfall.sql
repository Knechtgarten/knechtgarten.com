-- Fahrzeug nicht verfügbar (Garage, Service, MFK, Reparatur): art 'ausfall', freitext = Art (+ Notiz), beginn/ende, ohne Person (2026-11-28)
do $$ declare c record; begin
  for c in select conname, pg_get_constraintdef(oid) d from pg_constraint where conrelid = 'public.planer_ressource_einsatz'::regclass and contype = 'c' loop
    if c.d like '%zuteilung%stamm_weg%' or c.d like '%einsatz_id IS NOT NULL) OR ((person_id IS NOT NULL)%' then execute format('alter table public.planer_ressource_einsatz drop constraint %I', c.conname); end if;
  end loop;
end $$;
alter table public.planer_ressource_einsatz add constraint planer_ressource_einsatz_art_chk check (art in ('zuteilung', 'stamm_weg', 'ausfall'));
alter table public.planer_ressource_einsatz add constraint planer_ressource_einsatz_ziel_chk check (einsatz_id is not null or (person_id is not null and beginn is not null and ende is not null) or (art = 'ausfall' and beginn is not null and ende is not null));
select pg_get_constraintdef(oid) d from pg_constraint where conrelid = 'public.planer_ressource_einsatz'::regclass and contype = 'c';
