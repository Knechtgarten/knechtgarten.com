-- Kundenordner automatisch (Stefan 2026-12-07), sobald für einen Kunden eine Offerte ansteht:
--   • Pendenz im Offerten-Board mit Kunde (Liste «offerte» oder «of_…») – das ist der frühe, normale Weg
--   • Offerte im Offertentool mit Kunde (Absicherung, z. B. Offerte ohne Pendenz)
-- Hat der Kunde noch keinen Kundenordner → Edge Function drive-ablage {aktion:'kundenordner'}: gleichnamigen Ordner aus A–Z/Archiv
-- übernehmen oder in A–Z neu anlegen. Pro Kunde nur einmal (danach gibt es ja einen Ordner).
create or replace function kundenordner_melden(p_kunde uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kunde is null or exists (select 1 from kunde_ordner where kunde_id = p_kunde) then return; end if;
  perform net.http_post(
    url := 'https://oalapdxinqlnzwxhyuzy.supabase.co/functions/v1/drive-ablage',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('aktion', 'kundenordner', 'kunde_id', p_kunde), timeout_milliseconds := 120000);
exception when others then null; -- Drive darf nie das Speichern verhindern
end $$;
revoke all on function kundenordner_melden(uuid) from public, anon, authenticated;

drop trigger if exists kundenordner_offerte on offerte;
drop function if exists kundenordner_bei_offerte();
create or replace function kundenordner_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'offerte'
     or exists (select 1 from pendenz_liste l where l.id = new.liste_id and (l.art_id = 'offerte' or l.art_id like 'of\_%')) then
    perform kundenordner_melden(new.kunde_id);
  end if;
  return null;
exception when others then return null;
end $$;
revoke all on function kundenordner_trigger() from public, anon, authenticated;

create trigger kundenordner_offerte after insert or update of kunde_id on offerte
  for each row when (new.kunde_id is not null) execute function kundenordner_trigger();
drop trigger if exists kundenordner_pendenz on pendenz;
create trigger kundenordner_pendenz after insert or update of kunde_id, liste_id on pendenz
  for each row when (new.kunde_id is not null) execute function kundenordner_trigger();
