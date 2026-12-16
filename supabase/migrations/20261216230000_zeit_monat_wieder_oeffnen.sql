-- Abgeschlossenen Monat wieder öffnen (Stefan 2026-12-16): Büro öffnet mit Notiz, ändert Zeiten/Absenzen und gibt neu zum Visieren.
-- auf_am nach dem letzten Visum = offen. verlauf = alle Öffnungen mit Grund und Zahlen vorher (für Lohn/Nachweis). Echt und in der Testumgebung.
alter table public.zeit_monat add column if not exists auf_am timestamptz, add column if not exists verlauf jsonb not null default '[]';
alter table test.zeit_monat add column if not exists auf_am timestamptz, add column if not exists verlauf jsonb not null default '[]';
create or replace view public.test_zeit_monat with (security_invoker = true) as select * from test.zeit_monat;

create or replace function public.zeit_monate_zu() returns table (benutzer_id uuid, monat date) language sql stable security definer set search_path to 'public' as $$
  select v.benutzer_id, v.monat from zeit_visum v where not exists (select 1 from zeit_monat a where a.benutzer_id = v.benutzer_id and a.monat = v.monat and a.auf_am >= v.am)
    and v.am = (select max(w.am) from zeit_visum w where w.benutzer_id = v.benutzer_id and w.monat = v.monat)
  union select m.benutzer_id, m.monat from zeit_monat m where m.frei_am is not null and m.einwand is null $$;
create or replace function test.zeit_monate_zu() returns table (benutzer_id uuid, monat date) language sql stable security definer set search_path to 'test', 'public' as $$
  select v.benutzer_id, v.monat from zeit_visum v where not exists (select 1 from zeit_monat a where a.benutzer_id = v.benutzer_id and a.monat = v.monat and a.auf_am >= v.am)
    and v.am = (select max(w.am) from zeit_visum w where w.benutzer_id = v.benutzer_id and w.monat = v.monat)
  union select m.benutzer_id, m.monat from zeit_monat m where m.frei_am is not null and m.einwand is null $$;

create or replace function public.zeit_monat_oeffnen(p_id uuid, p_monat date, p_notiz text, p_vorher jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare m date := date_trunc('month', p_monat)::date; v timestamptz;
begin
  if not zeit_buero() then raise exception 'Keine Berechtigung.'; end if;
  if coalesce(trim(p_notiz), '') = '' then raise exception 'Bitte einen Grund eingeben.'; end if;
  select max(am) into v from zeit_visum where benutzer_id = p_id and monat = m;
  if v is null then raise exception 'Der Monat ist noch nicht abgeschlossen.'; end if;
  if exists (select 1 from zeit_monat where benutzer_id = p_id and monat = m and auf_am >= v) then raise exception 'Der Monat ist schon wieder offen.'; end if;
  if exists (select 1 from zeit_abschluss where benutzer_id = p_id and jahr >= extract(year from m)::int) then raise exception 'Das Jahr ist abgeschlossen. Bitte zuerst den Jahresabschluss aufheben.'; end if;
  if exists (select 1 from zeit_austritt where benutzer_id = p_id) then raise exception 'Der Austritt ist abgeschlossen. Bitte zuerst den Austrittsabschluss aufheben.'; end if;
  insert into zeit_monat (benutzer_id, monat, auf_am, verlauf)
    values (p_id, m, now(), jsonb_build_array(jsonb_build_object('am', now(), 'von', auth.uid(), 'notiz', left(trim(p_notiz), 1000), 'visum', v, 'vorher', p_vorher)))
  on conflict (benutzer_id, monat) do update set auf_am = now(), frei_am = null, spaeter_bis = null, einwand = null, einwand_am = null, verlauf = zeit_monat.verlauf || excluded.verlauf;
end $$;
do $do$ declare d text; begin
  d := pg_get_functiondef('public.zeit_monat_oeffnen'::regproc);
  d := replace(replace(replace(replace(d, 'FUNCTION public.', 'FUNCTION test.'), 'SET search_path TO ''public''', 'SET search_path TO ''test'', ''public'''), 'now()', 'test.jetzt()'), 'auth.uid()', 'test.uid()');
  if position('''test'', ''public''' in d) = 0 then raise exception 'search_path nicht ersetzt'; end if;
  execute d;
end $do$;
create or replace function public.test_zeit_monat_oeffnen(p_id uuid, p_monat date, p_notiz text, p_vorher jsonb) returns void language sql set search_path to 'test', 'public' as $$ select test.zeit_monat_oeffnen(p_id, p_monat, p_notiz, p_vorher) $$;
revoke all on function public.zeit_monat_oeffnen(uuid, date, text, jsonb), public.test_zeit_monat_oeffnen(uuid, date, text, jsonb), test.zeit_monat_oeffnen(uuid, date, text, jsonb) from public, anon;
grant execute on function public.zeit_monat_oeffnen(uuid, date, text, jsonb), public.test_zeit_monat_oeffnen(uuid, date, text, jsonb), test.zeit_monat_oeffnen(uuid, date, text, jsonb) to authenticated;
notify pgrst, 'reload schema';
