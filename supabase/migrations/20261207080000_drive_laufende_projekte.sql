-- Drive-Umbau Etappe 6 (2026-12-07): «1 Laufende Projekte» = Drive-Verknüpfungen auf die Kundenordner in «2 Kunden A–Z».
-- Laufend = Kunde hat ein offenes Projekt (projekt.archiviert_am null) ODER Schalter kunde.drive_laufend (von Hand, z. B. Pflege ohne Offerte).
-- Bei jeder Änderung ruft die Datenbank die Edge Function drive-ablage {aktion:'laufend', kunde_id} auf; sie gleicht nur mit dem Stand
-- in der Datenbank ab (darum ohne Anmeldung aufrufbar, kann nichts Fremdes anlegen).

alter table kunde add column if not exists drive_laufend boolean not null default false;

create or replace function drive_laufend_melden(p_kunde uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kunde is null then return; end if;
  perform net.http_post(
    url := 'https://oalapdxinqlnzwxhyuzy.supabase.co/functions/v1/drive-ablage',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('aktion', 'laufend', 'kunde_id', p_kunde), timeout_milliseconds := 60000);
exception when others then null; -- Drive darf nie das Speichern verhindern
end $$;
revoke all on function drive_laufend_melden(uuid) from public, anon, authenticated;

create or replace function drive_laufend_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'projekt' then
    if tg_op in ('INSERT', 'UPDATE') then perform drive_laufend_melden(new.kunde_id); end if;
    if tg_op in ('DELETE') or (tg_op = 'UPDATE' and old.kunde_id is distinct from new.kunde_id) then perform drive_laufend_melden(old.kunde_id); end if;
  elsif tg_table_name = 'kunde' then perform drive_laufend_melden(new.id);
  elsif tg_table_name = 'kunde_ordner' then perform drive_laufend_melden(coalesce(new.kunde_id, old.kunde_id));
  end if;
  return null;
end $$;

drop trigger if exists drive_laufend_projekt on projekt;
create trigger drive_laufend_projekt after insert or delete or update of archiviert_am, kunde_id on projekt
  for each row execute function drive_laufend_trigger();
drop trigger if exists drive_laufend_kunde on kunde;
create trigger drive_laufend_kunde after update of drive_laufend on kunde
  for each row when (old.drive_laufend is distinct from new.drive_laufend) execute function drive_laufend_trigger();
drop trigger if exists drive_laufend_ordner on kunde_ordner;
create trigger drive_laufend_ordner after insert or delete on kunde_ordner
  for each row execute function drive_laufend_trigger();
