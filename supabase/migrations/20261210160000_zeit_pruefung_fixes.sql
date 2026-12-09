-- 2026-12-10 Prüfung Zeiterfassung, Nachbesserungen:
-- 1) zeit_buero(): wer keine Rechtegruppe hat, ist NICHT automatisch Büro (recht_wert gibt dann überall «J»).
create or replace function zeit_buero() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from benutzer b where b.id = auth.uid() and b.aktiv and (b.rolle = 'admin' or b.recht_gruppe_id is not null))
     and recht_wert('zeit', 'verwalten', 'an') = 'J' and ist_eingeloggter_benutzer();
$$;
-- 2) Visum merkt sich auch die im Monat bezogenen Ferientage (Vergleich «seit dem Visum geändert?» ohne Ferienanspruch-Effekte)
alter table public.zeit_visum add column if not exists ferien_bezogen numeric;
drop function if exists zeit_visieren(date, text, int, numeric, int);
create or replace function zeit_visieren(p_monat date, p_geraet text, p_saldo int, p_ferien numeric, p_ist int, p_bezogen numeric default null) returns void
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_monat)::date;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet.'; end if;
  if m >= date_trunc('month', (now() at time zone 'Europe/Zurich'))::date then raise exception 'Der Monat ist noch nicht vorbei.'; end if;
  insert into zeit_visum (benutzer_id, monat, geraet, saldo_min, ferien, ist_min, ferien_bezogen) values (auth.uid(), m, left(p_geraet, 400), p_saldo, p_ferien, p_ist, p_bezogen);
end $$;
grant execute on function zeit_visieren(date, text, int, numeric, int, numeric) to authenticated;
-- 3) Rahmen Krank/Unfall 50 %: auch Löschen nur mit Planer-Recht für diese Person
create or replace function zeit_sperre_loeschen_recht() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.art in ('unfall50', 'krank50') and not planer_darf_person(old.person_id) then raise exception 'Keine Berechtigung für diese Person.'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists zeit_sperre_loeschen_recht on public.planer_sperre;
create trigger zeit_sperre_loeschen_recht before delete or update on public.planer_sperre for each row execute function zeit_sperre_loeschen_recht();
