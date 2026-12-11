-- Drive-Ordner für Objekte (2026-12-11): eigener Ordner pro Objekt in «2 Kunden A–Z», Name «Kunde, Objekt Strasse, Ort»
alter table public.kunde_ordner add column if not exists objekt_id uuid references public.kunde_objekt(id) on delete set null;
create index if not exists kunde_ordner_objekt on public.kunde_ordner(objekt_id) where objekt_id is not null;
-- «Verknüpfung Laufende Projekte» pro Objektordner (nur von Hand; Projekte kennen kein Objekt)
alter table public.kunde_objekt add column if not exists drive_laufend boolean not null default false;

create or replace function public.drive_laufend_trigger()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if tg_table_name = 'projekt' then
    if new.kunde_id is not null and (tg_op = 'INSERT'
        or (tg_op = 'UPDATE' and old.archiviert_am is null and new.archiviert_am is not null)) then
      update kunde set drive_laufend = null where id = new.kunde_id and drive_laufend is not null; -- meldet selbst (Trigger auf kunde)
    end if;
    if tg_op in ('INSERT', 'UPDATE') then perform drive_laufend_melden(new.kunde_id); end if;
    if tg_op in ('DELETE') or (tg_op = 'UPDATE' and old.kunde_id is distinct from new.kunde_id) then perform drive_laufend_melden(old.kunde_id); end if;
  elsif tg_table_name = 'kunde' then perform drive_laufend_melden(new.id);
  elsif tg_table_name = 'kunde_ordner' then perform drive_laufend_melden(coalesce(new.kunde_id, old.kunde_id));
  elsif tg_table_name = 'kunde_objekt' then perform drive_laufend_melden(new.kunde_id);
  end if;
  return null;
end $function$;

drop trigger if exists drive_laufend_objekt on public.kunde_objekt;
create trigger drive_laufend_objekt after update of drive_laufend on public.kunde_objekt
  for each row when (old.drive_laufend is distinct from new.drive_laufend) execute function public.drive_laufend_trigger();
