-- Bisher feste Regeln als Rechte pro Gruppe (Einstellungen › Gruppen & Rechte), 2026-12-17
-- Startwerte = bisheriges Verhalten: Büro ja, alle anderen nein, am Handy überall nur ansehen
insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert)
select g.id, v.t, v.b, v.a, case when g.schluessel in ('buero', 'buero_hr') then 'J' else 'N' end
from recht_gruppe g cross join (values
  ('pool', '_tool', 'sichtbar'), ('cad', '_tool', 'sichtbar'), ('bew', '_tool', 'sichtbar'),
  ('offerten', 'projekte', 'an'), ('verw', 'mwst', 'an')) v(t, b, a)
where not g.ist_admin
on conflict do nothing;
insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert)
select g.id, 'handy', b, 'an', 'N' from recht_gruppe g cross join unnest(array['offerten', 'kontakte', 'wissen', 'pool', 'cad']) b
on conflict do nothing;

do $$
declare r record; p record;
begin
  for r in select * from (values
    ('pool_planung',         $q$recht_darf('pool','_tool','sichtbar')$q$, null),
    ('pool_planung_version', $q$recht_darf('pool','_tool','sichtbar')$q$, null),
    ('pool_katalog',         $q$recht_darf('pool','_tool','sichtbar')$q$, 'ist_eingeloggter_benutzer()'),
    ('cad_plan',             $q$recht_darf('cad','_tool','sichtbar')$q$, null),
    ('bewilligung',          $q$recht_darf('bew','_tool','sichtbar')$q$, null),
    ('bew_planlink',         $q$recht_darf('bew','_tool','sichtbar')$q$, null),
    ('bew_waermepumpe',      $q$recht_darf('bew','_tool','sichtbar')$q$, null),
    ('projekt',              $q$recht_darf('offerten','projekte','an') or recht_darf('bew','_tool','sichtbar')$q$, 'ist_eingeloggter_benutzer()'),
    ('projekt_einstellung',  $q$recht_darf('offerten','projekte','an')$q$, 'ist_eingeloggter_benutzer()'),
    ('projekt_material_nie', $q$recht_darf('offerten','projekte','an')$q$, 'ist_eingeloggter_benutzer()'),
    ('mwst_satz',            $q$recht_darf('verw','mwst','an')$q$, 'ist_eingeloggter_benutzer()')
  ) v(t, bed, lesen) loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = r.t loop
      execute format('drop policy %I on public.%I', p.policyname, r.t);
    end loop;
    if r.lesen is not null then execute format('create policy %I on public.%I for select using (%s)', r.t || '_lesen', r.t, r.lesen); end if;
    execute format('create policy %I on public.%I for all using (%s) with check (%s)', r.t || '_schreiben', r.t, r.bed, r.bed);
  end loop;
end $$;
drop policy bew_planlink_log_lesen on bew_planlink_log;
create policy bew_planlink_log_lesen on bew_planlink_log for select using (recht_darf('bew','_tool','sichtbar'));

-- Dateien: Baugesuch-Unterlagen (auch Nachbarn, Unterschriften) bisher für alle lesbar, neu nur mit Recht
drop policy bew_unterlagen_lesen on storage.objects;
drop policy bew_unterlagen_schreiben on storage.objects;
drop policy bew_unterlagen_aendern on storage.objects;
drop policy bew_unterlagen_loeschen on storage.objects;
create policy bew_unterlagen_alle on storage.objects for all
  using (bucket_id = 'bew-unterlagen' and public.recht_darf('bew','_tool','sichtbar'))
  with check (bucket_id = 'bew-unterlagen' and public.recht_darf('bew','_tool','sichtbar'));
drop policy pool_bilder_schreiben on storage.objects;
drop policy pool_bilder_loeschen on storage.objects;
create policy pool_bilder_schreiben on storage.objects for insert with check (bucket_id = 'pool-bilder' and public.recht_darf('pool','_tool','sichtbar'));
create policy pool_bilder_loeschen on storage.objects for delete using (bucket_id = 'pool-bilder' and public.recht_darf('pool','_tool','sichtbar'));
