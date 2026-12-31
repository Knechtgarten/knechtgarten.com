-- Temporäre und Schnupperlernende: von den Kunden nur Name und Adresse (Funktion kunde_adressen), alles andere gesperrt.
-- Zusätzliche (restriktive) Regeln: die bestehenden Regeln bleiben unverändert, für alle anderen Gruppen ändert sich nichts.
create or replace function public.ist_extern() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from benutzer b join recht_gruppe g on g.id = b.recht_gruppe_id
    where b.id = auth.uid() and g.schluessel in ('temp', 'schnupper') and coalesce(b.rolle, '') <> 'admin');
$$;

do $$ declare t text; begin
  foreach t in array array['kunde','kunde_adresse_verlauf','kunde_anlage','kunde_bereich','kunde_beziehung','kunde_objekt','kunde_ordner','kontakt_verknuepfung',
    'lieferant','lieferant_datenabgleich','easybill_lieferant','easybill_dokument','easybill_angebot_zeile','easybill_abgleich',
    'offerte_eigene_position_material','offerte_eigene_teilschritt_zeile','offerte_ki_verlauf','offerte_tabelle_wert','projekt','pflege_kunde','pflege_dokument'] loop
    execute format('drop policy if exists %I on public.%I', t || '_nicht_extern', t);
    execute format('create policy %I on public.%I as restrictive for select to authenticated using (not (select ist_extern()))', t || '_nicht_extern', t);
  end loop; end $$;
-- Eigene Fotos und Pendenzen bleiben sichtbar
drop policy if exists pflege_foto_nicht_extern on public.pflege_foto;
create policy pflege_foto_nicht_extern on public.pflege_foto as restrictive for select to authenticated using (not (select ist_extern()) or erstellt_von = (select auth.uid()));
drop policy if exists pendenz_nicht_extern on public.pendenz;
create policy pendenz_nicht_extern on public.pendenz as restrictive for select to authenticated using (not (select ist_extern()) or erstellt_von = (select auth.uid()));
drop policy if exists kundendateien_nicht_extern on storage.objects;
create policy kundendateien_nicht_extern on storage.objects as restrictive for select to authenticated
  using (bucket_id not in ('pflege-fotos', 'pflege-dokumente', 'pendenz-dateien') or owner_id = (select auth.uid())::text or not (select public.ist_extern()));

-- Kunden mit Name und Adresse, gleiche Form wie die Tabelle (alle übrigen Felder leer)
create or replace function public.kunde_adressen() returns setof kunde language sql stable security definer set search_path to 'public' as $$
  select (jsonb_populate_record(null::kunde, jsonb_build_object('id', k.id, 'name', k.name, 'firma', k.firma, 'vorname', k.vorname, 'nachname', k.nachname,
    'strasse', k.strasse, 'plz', k.plz, 'ort', k.ort, 'geo_lat', k.geo_lat, 'geo_lon', k.geo_lon, 'inaktiv', k.inaktiv))).*
  from kunde k where (select ist_eingeloggter_benutzer()) and (not (select ist_extern()) or (select recht_wert('plan', '_tool', 'sichtbar')) = 'J'
    -- ohne Planer (Schnupperlernende): nur die Baustellen, auf denen die Person selber eingeteilt ist
    or k.id in (select e.kunde_id from planer_einsatz e where e.person_id in (
      select pp.id from planer_person pp where pp.benutzer_id = auth.uid()
      union select h.mit_person_id from planer_einsatz h join planer_person pp on pp.id = h.person_id where pp.benutzer_id = auth.uid() and h.art = 'hilfe' and h.ende > now() - interval '14 days')
      and e.ende > now() - interval '14 days'));
$$;
revoke all on function public.kunde_adressen() from public, anon; grant execute on function public.kunde_adressen() to authenticated;

-- Suchen der KI-Offerte (security definer): nicht für Temporäre
do $$ declare d text; begin
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'ki_easybill_zeilen_suche' and p.pronamespace = 'public'::regnamespace;
  if d not like '%ist_extern%' then execute replace(d, 'where bezeichnung ilike', 'where not ist_extern() and bezeichnung ilike'); end if;
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname = 'ki_offerten_zeilen_suche' and p.pronamespace = 'public'::regnamespace;
  if d not like '%ist_extern%' then execute replace(d, 'where (z->>''bezeichnung'') ilike', 'where not ist_extern() and (z->>''bezeichnung'') ilike'); end if;
end $$;

-- Rechte und Startseite
insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert)
  select g.id, 'plan', x.b, 'an', 'J' from recht_gruppe g cross join (values ('reservieren'), ('adressen')) x(b) where g.schluessel = 'temp'
  on conflict (gruppe_id, tool_key, bereich_key, aktion) do update set wert = excluded.wert;
update recht_gruppe set handy_widgets = '{einsatz,schnell}' where schluessel in ('temp', 'schnupper');

-- Führerausweis der Mitarbeitenden: zwei Häkchen, Scans im privaten Speicher (nur Büro und Administrator)
alter table benutzer add column if not exists fahrausweis_b boolean not null default false, add column if not exists fahrausweis_be boolean not null default false;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('ausweise', 'ausweise', false, 10485760, '{image/jpeg,application/pdf}') on conflict (id) do nothing;
drop policy if exists ausweise_buero on storage.objects;
create policy ausweise_buero on storage.objects for all to authenticated using (bucket_id = 'ausweise' and (select public.ist_buero_oder_admin())) with check (bucket_id = 'ausweise' and (select public.ist_buero_oder_admin()));
