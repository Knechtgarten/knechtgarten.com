-- Monat ist fest, sobald er zum Visieren beim Mitarbeiter ist (Stefan 2026-12-16), vorher erst ab Visum.
-- «Stimmt nicht» (einwand) oder Zurückholen (frei_am = null) öffnet ihn wieder. Gilt für Zeiten, Korrekturen, Absenzen und Pensum, echt und in der Testumgebung.
create or replace function public.zeit_monate_zu() returns table (benutzer_id uuid, monat date) language sql stable security definer set search_path to 'public' as $$
  select v.benutzer_id, v.monat from zeit_visum v union select m.benutzer_id, m.monat from zeit_monat m where m.frei_am is not null and m.einwand is null $$;
create or replace function test.zeit_monate_zu() returns table (benutzer_id uuid, monat date) language sql stable security definer set search_path to 'test', 'public' as $$
  select v.benutzer_id, v.monat from zeit_visum v union select m.benutzer_id, m.monat from zeit_monat m where m.frei_am is not null and m.einwand is null $$;
revoke all on function public.zeit_monate_zu() from public, anon, authenticated;
revoke all on function test.zeit_monate_zu() from public, anon, authenticated;
do $do$ declare r record; d text; begin
  for r in select p.oid, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname in ('public', 'test') and p.proname in ('zeit_monat_fest', 'zeit_absenz_schutz', 'zeit_fest_ab') loop
    d := pg_get_functiondef(r.oid);
    if position('from zeit_visum v' in d) = 0 then raise exception 'nicht gefunden: %.%', r.nspname, r.proname; end if;
    d := replace(d, 'from zeit_visum v', 'from zeit_monate_zu() v');
    d := replace(d, 'ist bestätigt und fest. Bitte eine Korrektur mit heutigem Datum erfassen.', 'ist schon abgegeben und fest. Bitte eine Korrektur im laufenden Monat erfassen.');
    d := replace(d, 'ist bestätigt und fest.', 'ist schon abgegeben und fest.');
    d := replace(d, 'schon visierten Monat', 'schon abgegebenen Monat');
    d := replace(d, 'ein Monat schon visiert', 'ein Monat schon abgegeben');
    execute d;
  end loop;
end $do$;
