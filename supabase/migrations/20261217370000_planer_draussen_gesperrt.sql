-- Planer und Kalender für alle draussen nur zum Ansehen (Wunsch Stefan 2026-12-17). Gilt zusätzlich zu Gruppen & Rechte,
-- damit die Gruppen-Rechte für später eingestellt bleiben. Freigeben nach der Instruktion: app_einstellung planer_draussen = 'kalender'.
-- Dann ändern die Berechtigten ihre eigenen Einsätze im Kalender; die Planer-Seite selbst bleibt draussen immer nur zum Ansehen.
-- Anhänger reservieren (planer_ressource_einsatz) bleibt möglich.
insert into public.app_einstellung (schluessel, wert) values ('planer_draussen', 'ansehen')
on conflict (schluessel) do update set wert = excluded.wert, aktualisiert_am = now();
create or replace function public.planer_schreiben_frei() returns boolean language sql stable security definer set search_path to 'public' as $$
  select ist_buero_oder_admin() or coalesce((select wert = 'kalender' from app_einstellung where schluessel = 'planer_draussen'), false) $$;
do $$ declare t text; begin
  foreach t in array array['planer_einsatz', 'planer_einsatz_info', 'planer_serie', 'planer_vorrat', 'planer_markierung', 'planer_sperre', 'planer_vorschlag_notiz'] loop
    execute format('drop policy if exists %I on public.%I', t || '_frei_neu', t);
    execute format('drop policy if exists %I on public.%I', t || '_frei_aendern', t);
    execute format('drop policy if exists %I on public.%I', t || '_frei_loeschen', t);
    execute format('create policy %I on public.%I as restrictive for insert with check ((select planer_schreiben_frei()))', t || '_frei_neu', t);
    execute format('create policy %I on public.%I as restrictive for update using ((select planer_schreiben_frei()))', t || '_frei_aendern', t);
    execute format('create policy %I on public.%I as restrictive for delete using ((select planer_schreiben_frei()))', t || '_frei_loeschen', t);
  end loop;
end $$;
-- Dateien an einem Einsatz
drop policy if exists planer_datei_frei_neu on public.planer_datei;
drop policy if exists planer_datei_frei_aendern on public.planer_datei;
drop policy if exists planer_datei_frei_loeschen on public.planer_datei;
create policy planer_datei_frei_neu on public.planer_datei as restrictive for insert with check (einsatz_id is null or (select planer_schreiben_frei()));
create policy planer_datei_frei_aendern on public.planer_datei as restrictive for update using (einsatz_id is null or (select planer_schreiben_frei()));
create policy planer_datei_frei_loeschen on public.planer_datei as restrictive for delete using (einsatz_id is null or (select planer_schreiben_frei()));
