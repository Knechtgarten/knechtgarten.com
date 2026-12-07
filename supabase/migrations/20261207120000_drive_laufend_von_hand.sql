-- «1 Laufende Projekte» von Hand auch bei offenem Projekt (Stefan 2026-12-07):
-- kunde.drive_laufend: null = automatisch (offenes Projekt), true = von Hand drin, false = von Hand draussen.
-- Ein neues Projekt setzt den Kunden wieder auf automatisch.
alter table kunde alter column drive_laufend drop not null, alter column drive_laufend drop default;
update kunde set drive_laufend = null where drive_laufend = false;

create or replace function drive_laufend_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'projekt' then
    if tg_op = 'INSERT' and new.kunde_id is not null then
      update kunde set drive_laufend = null where id = new.kunde_id and drive_laufend is not null; -- meldet selbst (Trigger auf kunde)
    end if;
    if tg_op in ('INSERT', 'UPDATE') then perform drive_laufend_melden(new.kunde_id); end if;
    if tg_op in ('DELETE') or (tg_op = 'UPDATE' and old.kunde_id is distinct from new.kunde_id) then perform drive_laufend_melden(old.kunde_id); end if;
  elsif tg_table_name = 'kunde' then perform drive_laufend_melden(new.id);
  elsif tg_table_name = 'kunde_ordner' then perform drive_laufend_melden(coalesce(new.kunde_id, old.kunde_id));
  end if;
  return null;
end $$;
