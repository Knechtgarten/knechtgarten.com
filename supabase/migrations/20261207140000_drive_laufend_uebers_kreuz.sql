-- «1 Laufende Projekte» übers Kreuz (Stefan 2026-12-07):
-- Neues Projekt → automatisch rein (von Hand rausnehmen geht). Projekt abgeschlossen → automatisch raus,
-- auch wenn das Häkchen von Hand gesetzt war. Beides setzt kunde.drive_laufend wieder auf automatisch (null).
create or replace function drive_laufend_trigger() returns trigger language plpgsql security definer set search_path = public as $$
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
  end if;
  return null;
end $$;
