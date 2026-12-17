-- Planer-Sperre für alle draussen gilt nur während der Testphase und fällt am 11.1.2027 um 00:00 von selbst weg (Stefan 2026-12-17).
-- An Rechten und Daten wurde nichts geändert: danach gilt genau wieder, was vorher galt. Kein Auftrag, kein Handgriff nötig.
create or replace function public.planer_schreiben_frei() returns boolean language sql stable security definer set search_path to 'public' as $$
  select ist_buero_oder_admin() or coalesce(now() >= testphase_ende(), true) $$;
delete from public.app_einstellung where schluessel = 'planer_draussen';
do $$ declare t text; begin
  foreach t in array array['planer_magazin', 'bauprogramm', 'bauprogramm_block'] loop
    execute format('drop policy if exists %I on public.%I', t || '_frei_neu', t);
    execute format('drop policy if exists %I on public.%I', t || '_frei_aendern', t);
    execute format('drop policy if exists %I on public.%I', t || '_frei_loeschen', t);
    execute format('create policy %I on public.%I as restrictive for insert with check ((select planer_schreiben_frei()))', t || '_frei_neu', t);
    execute format('create policy %I on public.%I as restrictive for update using ((select planer_schreiben_frei()))', t || '_frei_aendern', t);
    execute format('create policy %I on public.%I as restrictive for delete using ((select planer_schreiben_frei()))', t || '_frei_loeschen', t);
  end loop;
end $$;
alter policy planer_datei_frei_neu on public.planer_datei with check ((einsatz_id is null and magazin_id is null) or (select planer_schreiben_frei()));
alter policy planer_datei_frei_aendern on public.planer_datei using ((einsatz_id is null and magazin_id is null) or (select planer_schreiben_frei()));
alter policy planer_datei_frei_loeschen on public.planer_datei using ((einsatz_id is null and magazin_id is null) or (select planer_schreiben_frei()));
