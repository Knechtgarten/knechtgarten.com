-- Notiz bei Lieferanten (Kachel «Adresse & Kontakt»), nur im Knecht-Tool. Mit Easybill-Adresse dort, sonst an unserer Lieferantenliste.
alter table public.easybill_lieferant add column if not exists notiz text;
alter table public.lieferant add column if not exists notiz text;
-- Die Tabellen darf nur der Administrator ändern, die Notiz auch das Büro
create or replace function public.lieferant_notiz_setzen(p_easybill bigint, p_lieferant uuid, p_notiz text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(ist_buero_oder_admin(), false) then raise exception 'Keine Berechtigung'; end if;
  if p_easybill is not null then update easybill_lieferant set notiz = left(p_notiz, 4000) where easybill_id = p_easybill;
  else update lieferant set notiz = left(p_notiz, 4000) where id = p_lieferant; end if;
  return found;
end $$;
revoke all on function public.lieferant_notiz_setzen(bigint, uuid, text) from public, anon;
grant execute on function public.lieferant_notiz_setzen(bigint, uuid, text) to authenticated;
