-- Testumgebung Zeiterfassung (2026-12-16): eigener Bereich «test» mit Kopien der Zeit-/Absenz-Tabellen und DENSELBEN Regeln (Funktionen, Trigger, RLS
-- werden aus public kopiert; auth.uid() → test.uid() = gewählte Person, now() → test.jetzt() = gewähltes Datum; beides kommt als Kopfzeile von kg-test.js).
-- Erreichbar nur über die Views/Funktionen public.test_*. Zugriff nur Admin und Büro + HR. Die echten Tabellen werden nur gelesen.
-- Nach Änderungen an zeit_*-Tabellen oder -Regeln: diese Datei nochmals ausführen (baut alles neu).
drop schema if exists test cascade;
create schema test;
revoke all on schema test from public;
grant usage on schema test to authenticated;

create function test.darf() returns boolean language sql stable security definer set search_path = public as $$ select public.ist_admin() or public.zeit_buero() $$;
create function test.kopf(k text) returns text language sql stable as $$ select nullif(current_setting('request.headers', true)::json ->> k, '') $$;
create function test.jetzt() returns timestamptz language sql stable as $$
  select case when test.kopf('x-test-heute') is null then now() else ((test.kopf('x-test-heute'))::date + (now() at time zone 'Europe/Zurich')::time) at time zone 'Europe/Zurich' end $$;
create function test.uid() returns uuid language sql stable as $$ select case when test.darf() then coalesce(test.kopf('x-test-person')::uuid, auth.uid()) end $$;

do $do$
declare
  tabs text[] := array['benutzer','planer_absenz_typ','planer_feiertag','app_einstellung','planer_einsatz','planer_datei','planer_sperre',
    'zeit_anstellung','zeit_tag','zeit_korrektur','zeit_abschluss','zeit_monat','zeit_visum','zeit_freigabe','zeit_austritt'];
  ohne text[] := array['benutzer_admin_schutz','benutzer_gruppe_rolle_sync'];
  rpcs text[] := array['zeit_visieren','zeit_freigeben','zeit_spaeter','zeit_einwand','zeit_freigabe_erledigt','zeit_monat_oeffnen','zeit_bestaetigen','zeit_austritt_bestaetigen','planer_ein_austritt','meine_gruppen_mitglieder'];
  hilf text[] := array['ist_admin','ist_buero_oder_admin','ist_eingeloggter_benutzer','recht_wert','planer_darf_person','planer_ein_austritt','meine_gruppen_mitglieder'];
  t text; r record; s text; fk text[] := '{}'; pol text[] := '{}'; trg text[] := '{}'; vor text := 'set local search_path = test, public';
begin
  perform set_config('check_function_bodies', 'off', true);
  -- 1) Tabellen
  foreach t in array tabs loop
    execute format('create table test.%I (like public.%I including all)', t, t);
    execute format('alter table test.%I enable row level security', t);
    execute format('grant select, insert, update, delete on test.%I to authenticated', t);
    for r in select column_name c, column_default d from information_schema.columns where table_schema = 'public' and table_name = t and (column_default ~ 'now\(\)' or column_default ~ 'auth\.uid\(\)') loop
      execute format('alter table test.%I alter column %I set default %s', t, r.c, replace(replace(r.d, 'now()', 'test.jetzt()'), 'auth.uid()', 'test.uid()'));
    end loop;
  end loop;
  -- 2) Definitionen aus public lesen (Namen ohne Schema)
  perform set_config('search_path', 'public', true);
  for r in select c.relname, k.conname, pg_get_constraintdef(k.oid) d from pg_constraint k join pg_class c on c.oid = k.conrelid
           where k.contype = 'f' and c.relnamespace = 'public'::regnamespace and c.relname = any(tabs) loop
    if r.d !~ 'ON DELETE' and r.d !~ 'REFERENCES auth' then r.d := r.d || ' ON DELETE CASCADE'; end if;
    if r.relname <> 'benutzer' or r.d !~ 'auth\.' then fk := fk || format('alter table test.%I add constraint %I %s', r.relname, r.conname, r.d); end if;
  end loop;
  for r in select * from pg_policies where schemaname = 'public' and tablename = any(tabs) loop
    s := format('create policy %I on test.%I for %s to authenticated', r.policyname, r.tablename, r.cmd);
    if r.qual is not null then
      if r.tablename = 'zeit_tag' then r.qual := '(' || r.qual || ') and tag <= (select test.jetzt())::date'; end if;   -- Tage nach «heute» gibt es noch nicht
      s := s || ' using (' || r.qual || ')'; end if;
    if r.with_check is not null then s := s || ' with check (' || r.with_check || ')'; end if;
    s := replace(s, 'auth.uid()', '(select test.uid())');
    s := regexp_replace(s, '\m(zeit_buero|ist_admin|ist_buero_oder_admin|ist_eingeloggter_benutzer)\(\)', '(select test.\1())', 'g');
    pol := pol || s;
  end loop;
  perform set_config('search_path', 'pg_catalog', true);
  for r in select pg_get_triggerdef(g.oid) d from pg_trigger g join pg_class c on c.oid = g.tgrelid join pg_proc p on p.oid = g.tgfoid
           where not g.tgisinternal and c.relnamespace = 'public'::regnamespace and c.relname = any(tabs)
             and (p.proname ~ '^zeit_' or p.proname in ('benutzer_ein_austritt_fest','planer_absenz_typ_fest','planer_feiertag_fest','app_einstellung_zeit_fest','planer_touch')) loop
    trg := trg || replace(r.d, 'public.', 'test.');
  end loop;
  -- 3) Funktionen kopieren
  for r in select p.oid, p.proname, pg_get_function_identity_arguments(p.oid) a, p.proconfig, pg_get_functiondef(p.oid) d from pg_proc p where p.pronamespace = 'public'::regnamespace
           and (p.proname ~ '^zeit_' or p.proname = any(hilf) or p.proname in ('benutzer_ein_austritt_fest','planer_absenz_typ_fest','planer_feiertag_fest','app_einstellung_zeit_fest','planer_touch'))
           and not p.proname = any(ohne) loop
    s := regexp_replace(r.d, 'FUNCTION public\.', 'FUNCTION test.');
    s := replace(s, 'SET search_path TO ''public''', 'SET search_path TO ''test'', ''public''');
    s := replace(replace(s, 'auth.uid()', 'test.uid()'), 'now()', 'test.jetzt()');
    s := replace(s, 'current_date', '(test.jetzt() at time zone ''Europe/Zurich'')::date');
    s := replace(s, 'public.', 'test.');
    perform set_config('search_path', 'test, public', true);
    execute s;
    if r.proconfig is null then execute format('alter function test.%I(%s) set search_path = test, public', r.proname, r.a); end if;
    perform set_config('search_path', 'pg_catalog', true);
  end loop;
  -- 4) anwenden
  perform set_config('search_path', 'test, public', true);
  foreach s in array fk loop execute s; end loop;
  foreach s in array pol loop execute s; end loop;
  foreach s in array trg loop execute s; end loop;
  -- 5) Zugang von aussen: Views und Funktionen public.test_*
  foreach t in array tabs loop
    execute format('drop view if exists public.test_%s', t);
    execute format('create view public.test_%s with (security_invoker = true) as select * from test.%I', t, t);
    execute format('revoke all on public.test_%s from anon, public', t);
    execute format('grant select, insert, update, delete on public.test_%s to authenticated', t);
  end loop;
  for r in select p.proname, pg_get_function_arguments(p.oid) a, pg_get_function_identity_arguments(p.oid) ia, pg_get_function_result(p.oid) res, p.proargnames n, p.pronargs k, p.proretset st
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any(rpcs) loop
    execute format('drop function if exists public.test_%s(%s)', r.proname, r.ia);
    execute format('create function public.test_%s(%s) returns %s language sql set search_path = test, public as $f$ select %s test.%s(%s) $f$',
      r.proname, r.a, r.res, case when r.st then '* from' else '' end, r.proname, coalesce(array_to_string(r.n[1:r.k], ', '), ''));
    execute format('revoke all on function public.test_%s(%s) from public, anon', r.proname, r.ia);
    execute format('grant execute on function public.test_%s(%s) to authenticated', r.proname, r.ia);
  end loop;
end $do$;

-- Testfälle: wer spielt welchen Fall (für die Checkliste)
create table test.fall (fall text primary key, benutzer_id uuid not null, sortierung int);
alter table test.fall enable row level security;
create policy fall_lesen on test.fall for select to authenticated using ((select test.darf()));
grant select on test.fall to authenticated;

-- Testjahr abfüllen: Kopie der Mitarbeitenden, erfundene Zeiten 1.1.2027–31.1.2028. Immer gleich (kein Zufall), damit man wieder von vorne beginnen kann.
create function test.fuellen() returns void language plpgsql security definer set search_path = test, public as $$
declare t text; sp text; y0 date := '2027-01-01'; y1 date := '2028-01-31';
begin
  foreach t in array array['benutzer','planer_absenz_typ','planer_feiertag','app_einstellung','planer_einsatz','planer_sperre','zeit_anstellung','zeit_tag','zeit_korrektur','zeit_abschluss','zeit_monat','zeit_visum','zeit_freigabe','zeit_austritt'] loop
    execute format('alter table test.%I disable trigger user', t); end loop;
  truncate zeit_tag, zeit_korrektur, zeit_abschluss, zeit_monat, zeit_visum, zeit_freigabe, zeit_austritt, zeit_anstellung, planer_sperre, planer_datei, planer_einsatz, planer_feiertag, planer_absenz_typ, test.app_einstellung, test.benutzer, test.fall;
  foreach t in array array['benutzer','planer_absenz_typ','planer_feiertag','app_einstellung','zeit_anstellung'] loop
    select string_agg(quote_ident(a.column_name), ',') into sp from information_schema.columns a join information_schema.columns b on b.table_schema = 'public' and b.table_name = t and b.column_name = a.column_name
      where a.table_schema = 'test' and a.table_name = t;
    execute format('insert into test.%I (%s) select %s from public.%I', t, sp, sp, t); end loop;
  -- Persönliches gehört nicht in den Test
  update test.benutzer set strasse = null, plz_ort = null, telefon = null, notfallkontakt = null, notizen = null, ahv_nr = null, unterschrift_pfad = null, mail_dokumente = null, zeit_ende = null,
    zeit_start = case when eintritt is null or eintritt < y0 then y0 else eintritt end where id is not null;
  delete from test.app_einstellung where schluessel <> 'zeit' and schluessel not in ('google_maps_browser_key', 'sicherheit_regeln');
  delete from zeit_anstellung where ab > '2026-12-31';
  update zeit_anstellung a set ab = '2026-01-01' where not exists (select 1 from zeit_anstellung b where b.benutzer_id = a.benutzer_id and b.ab < a.ab);

  -- Fälle verteilen (nach Eigenschaften, keine Namen im Code)
  insert into test.fall select f, id, n from (
    select b.id, row_number() over (order by (g.name ilike 'hilfs%') desc, b.id) n from test.benutzer b join zeit_anstellung a on a.benutzer_id = b.id left join public.recht_gruppe g on g.id = b.recht_gruppe_id
    where b.aktiv and b.rolle not in ('admin', 'buero_team') and a.lohnart = 'monat' and a.pensum = 100 and exists (select 1 from public.planer_person p where p.benutzer_id = b.id)) x
    join unnest(array['schule','eintritt','austritt','ueberzeit','unfall','militaer','unbezahlt','krank','pensum']) with ordinality u(f, i) on u.i = x.n;
  insert into test.fall select f, id, 10 + n from (
    select b.id, row_number() over (order by b.id) n from test.benutzer b join zeit_anstellung a on a.benutzer_id = b.id
    where b.aktiv and b.rolle not in ('admin', 'buero_team') and a.lohnart = 'monat' and a.pensum < 100 and exists (select 1 from public.planer_person p where p.benutzer_id = b.id)) x
    join unnest(array['minus','vergessen','konflikt','abwesend','ohneplan']) with ordinality u(f, i) on u.i = x.n;
  insert into test.fall select 'stunde', a.benutzer_id, 20 from zeit_anstellung a where a.lohnart = 'stunde' order by 2 limit 1;
  insert into test.fall select 'kurz', b.id, 21 from test.benutzer b where b.eintritt > y0 and b.austritt is not null and not exists (select 1 from zeit_anstellung a where a.benutzer_id = b.id) order by b.id limit 1;

  update test.benutzer set eintritt = '2027-03-15', zeit_start = '2027-03-15' where id = (select benutzer_id from test.fall where fall = 'eintritt');
  update test.benutzer set austritt = '2027-08-20' where id = (select benutzer_id from test.fall where fall = 'austritt');
  insert into zeit_anstellung (benutzer_id, ab, pensum, min_mo, min_di, min_mi, min_do, min_fr, min_sa, ferien_wochen, lohnart) select benutzer_id, '2027-01-01', 100, 504, 504, 504, 504, 504, 0, 5, 'monat' from test.fall where fall = 'kurz';
  insert into zeit_anstellung (benutzer_id, ab, pensum, min_mo, min_di, min_mi, min_do, min_fr, min_sa, ferien_wochen, lohnart) select benutzer_id, '2027-07-01', 80, 504, 504, 504, 504, 0, 0, 5, 'monat' from test.fall where fall = 'pensum';
  insert into zeit_korrektur (benutzer_id, datum, art, std_min, ferien_tage, notiz, erstellt_am)
    select b.id, b.zeit_start, 'start', (abs(hashtext(b.id::text)) % 45 - 8) * 60, (abs(hashtext('f' || b.id)) % 9) / 2.0, 'TEST: Startsaldo', y0::timestamptz
    from test.benutzer b join zeit_anstellung a on a.benutzer_id = b.id and a.lohnart = 'monat' and a.ab < '2027-01-01' where b.zeit_start = y0;

  -- Absenzen (wie im Planer: 06–18 Uhr)
  create temp table ab0 (person uuid, von date, bis date, titel text, notiz text) on commit drop;
  create temp table pp on commit drop as select distinct on (p.benutzer_id) p.benutzer_id b, p.id person, row_number() over (order by p.benutzer_id) n, coalesce(f.fall, '') fall from public.planer_person p join test.benutzer b on b.id = p.benutzer_id
    join (select distinct benutzer_id from zeit_anstellung) a on a.benutzer_id = p.benutzer_id left join test.fall f on f.benutzer_id = p.benutzer_id where b.aktiv order by p.benutzer_id, p.id;
  insert into ab0 select person, '2027-01-04', '2027-01-08', 'Ferien', null from pp where fall is distinct from 'eintritt' and fall is distinct from 'kurz' and fall is distinct from 'stunde';
  insert into ab0 select person, date '2027-07-05' + (n % 5)::int * 7, date '2027-07-05' + (n % 5)::int * 7 + 11, 'Ferien', null from pp where fall is distinct from 'austritt' and fall is distinct from 'kurz' and fall is distinct from 'stunde';
  insert into ab0 select person, '2027-07-05', '2027-07-09', 'Ferien', null from pp where fall = 'austritt';
  insert into ab0 select person, date '2027-10-04' + (n % 3)::int * 7, date '2027-10-04' + (n % 3)::int * 7 + 4, 'Ferien', null from pp where fall is distinct from 'austritt' and fall is distinct from 'kurz' and fall is distinct from 'stunde';
  insert into ab0 select person, '2027-12-27', '2027-12-31', 'Ferien', null from pp where fall is distinct from 'austritt' and fall is distinct from 'kurz' and fall is distinct from 'stunde';
  insert into ab0 select person, '2027-05-03', '2027-05-28', 'Unfall', null from pp where fall = 'unfall';
  insert into ab0 select person, '2027-08-30', '2027-09-17', 'Militär', null from pp where fall = 'militaer';
  insert into ab0 select person, '2027-02-15', '2027-02-26', 'Unbezahlter Urlaub', null from pp where fall = 'unbezahlt';
  insert into ab0 select person, '2027-02-08', '2027-02-12', 'Krank', null from pp where fall = 'krank';
  insert into ab0 select person, '2027-03-16', '2027-03-17', 'Krank', null from pp where fall = 'minus';
  insert into ab0 select person, d::date, d::date, 'Schule', null from pp, generate_series(date '2027-01-11', date '2027-12-13', '7 days') d where fall = 'schule' and d not between '2027-07-05' and '2027-08-13' and d not between '2027-10-04' and '2027-10-22';
  insert into ab0 select person, '2027-03-09', '2027-03-10', 'Kurs', null from pp where fall = 'ueberzeit';
  insert into ab0 select person, '2027-06-11', '2027-06-11', 'Bezahlt frei', 'Hochzeit' from pp where fall = 'militaer';
  insert into ab0 select person, d, d, 'Frei', null from pp, unnest(array[date '2027-03-04', date '2027-06-08']) d where fall = 'konflikt';
  insert into ab0 select person, '2027-04-30', '2027-04-30', 'Frei', null from pp where fall in ('ueberzeit', 'krank');
  insert into planer_einsatz (person_id, art, beginn, ende, titel, notiz) select person, 'absenz', (von + time '06:00') at time zone 'Europe/Zurich', (bis + time '18:00') at time zone 'Europe/Zurich', titel, notiz from ab0;
  insert into planer_sperre (person_id, beginn, ende, art) select person, timestamp '2027-05-31 06:00' at time zone 'Europe/Zurich', timestamp '2027-06-18 18:00' at time zone 'Europe/Zurich', 'unfall50' from pp where fall = 'unfall'
    union all select person, timestamp '2027-02-15 06:00' at time zone 'Europe/Zurich', timestamp '2027-02-26 18:00' at time zone 'Europe/Zurich', 'krank50' from pp where fall = 'krank';

  -- Arbeitstage
  insert into zeit_tag (benutzer_id, tag, beginn, ende, znueni_min, mittag_min, fix, fix_anteil, notiz, abwesend, erfasst_von, geaendert_am)
  select q.b, q.tag, case when q.fx is null and not q.abw then time '07:00' end,
    case when q.fx is null and not q.abw then time '07:00' + make_interval(mins => q.lang) end,
    case when q.fx is null and not q.abw then 15 else 0 end, case when q.fx is null and not q.abw and q.lang > 330 then 60 else 0 end,
    q.fx, case when q.fx is null then 0 else 1 end, case when q.abw then 'Zahnarzt' when q.fx = 'bezahlt' then 'Hochzeit' end, q.abw, q.b, (q.tag + time '17:30') at time zone 'Europe/Zurich'
  from (select z.b, z.tag, z.fx, z.abw,
      greatest(120, (round((z.soll * case when z.halb then .5 else 1 end + case when z.soll * case when z.halb then .5 else 1 end > 300 then 75 else 15 end) / 15.0) * 15
        + 15 * (z.h % 4 - 1 + case z.fall when 'ueberzeit' then 2 when 'minus' then -2 else 0 end
          + case when z.halb then 0 when extract(month from z.tag) in (4, 5, 6) then 2 when extract(month from z.tag) in (1, 11, 12) then -2 else 0 end))::int) lang
    from (select pp.b, d::date tag, pp.fall, abs(hashtext(pp.b::text || d::date)) h,
        case when a.lohnart = 'stunde' then case when extract(isodow from d) <= 3 then 480 else 0 end
          else (array[a.min_mo, a.min_di, a.min_mi, a.min_do, a.min_fr, a.min_sa, 0])[extract(isodow from d)::int] end soll,
        case x.titel when 'Schule' then 'schule' when 'Kurs' then 'kurs' when 'Bezahlt frei' then 'bezahlt' else case when pp.fall = 'ohneplan' and d in (date '2027-03-11', date '2027-09-09') then 'kurs' end end fx,
        pp.fall = 'abwesend' and d in (date '2027-02-11', date '2027-05-13') abw,
        exists (select 1 from planer_sperre s where s.person_id = pp.person and d + interval '12 hours' between s.beginn and s.ende) halb, x.titel
      from pp join test.benutzer u on u.id = pp.b cross join generate_series(y0::timestamp, y1::timestamp, '1 day') d
      join lateral (select * from zeit_anstellung n where n.benutzer_id = pp.b and n.ab <= d order by n.ab desc limit 1) a on true
      left join ab0 x on x.person = pp.person and d between x.von and x.bis
      where d >= greatest(u.zeit_start, y0) and (u.austritt is null or d <= u.austritt)) z
    where z.soll > 0 and not exists (select 1 from planer_feiertag f where f.datum = z.tag)
      and (z.titel is null or z.fx is not null or (z.fall = 'konflikt' and z.titel = 'Frei' and z.tag = '2027-03-04'))
      and not (z.fall = 'vergessen' and extract(day from z.tag) in (9, 10, 23))) q
  on conflict do nothing;
  insert into zeit_korrektur (benutzer_id, datum, notiz, std_min, erstellt_am) select benutzer_id, '2027-02-20', 'TEST: Pikett am Wochenende', 180, '2027-02-22 08:00+01' from test.fall where fall = 'ueberzeit';

  foreach t in array array['benutzer','planer_absenz_typ','planer_feiertag','app_einstellung','planer_einsatz','planer_sperre','zeit_anstellung','zeit_tag','zeit_korrektur','zeit_abschluss','zeit_monat','zeit_visum','zeit_freigabe','zeit_austritt'] loop
    execute format('alter table test.%I enable trigger user', t); end loop;
end $$;
revoke all on function test.fuellen() from public;

create or replace function public.test_zuruecksetzen() returns void language plpgsql security definer set search_path = test, public as $$
begin if not test.darf() then raise exception 'Keine Berechtigung.'; end if; perform test.fuellen(); end $$;
-- Viele Monate auf einmal visieren (Szenen «Mitte Jahr», «Jahresende»): Zahlen rechnet die Seite mit kg-zeit.js
create or replace function public.test_visieren_viele(p jsonb) returns int language plpgsql security definer set search_path = test, public as $$
declare n int;
begin
  if not test.darf() then raise exception 'Keine Berechtigung.'; end if;
  insert into zeit_monat (benutzer_id, monat, frei_am, frei_von) select (x->>'id')::uuid, (x->>'monat')::date, ((x->>'monat')::date + interval '1 month 1 day 9 hours') at time zone 'Europe/Zurich', auth.uid() from jsonb_array_elements(p) x on conflict (benutzer_id, monat) do nothing;
  insert into zeit_visum (benutzer_id, monat, am, geraet, saldo_min, ferien, ist_min, ferien_bezogen)
    select (x->>'id')::uuid, (x->>'monat')::date, ((x->>'monat')::date + interval '1 month 2 days 17 hours') at time zone 'Europe/Zurich', 'Testumgebung', (x->>'saldo')::int, (x->>'ferien')::numeric, (x->>'ist')::int, (x->>'bezogen')::numeric
    from jsonb_array_elements(p) x where not exists (select 1 from zeit_visum v where v.benutzer_id = (x->>'id')::uuid and v.monat = (x->>'monat')::date);
  get diagnostics n = row_count; return n;
end $$;
create or replace view public.test_fall with (security_invoker = true) as select * from test.fall;
revoke all on public.test_fall from anon, public; grant select on public.test_fall to authenticated;
revoke all on function public.test_zuruecksetzen() from public, anon; grant execute on function public.test_zuruecksetzen() to authenticated;
revoke all on function public.test_visieren_viele(jsonb) from public, anon; grant execute on function public.test_visieren_viele(jsonb) to authenticated;

select test.fuellen();
notify pgrst, 'reload schema';
