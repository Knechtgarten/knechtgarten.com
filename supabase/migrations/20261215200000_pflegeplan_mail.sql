-- Pflegeplan per Mail (2026-12-15): Betreff und drei Standardtexte in app_einstellung «pflegeplan_mail» (JSON: betreff, info, grob, fix).
-- Lesen: alle Angemeldeten (bestehende Policy). Schreiben: Büro/Admin.
drop policy if exists app_einstellung_pflegeplan_buero on public.app_einstellung;
create policy app_einstellung_pflegeplan_buero on public.app_einstellung for all to authenticated
  using (schluessel = 'pflegeplan_mail' and ist_buero_oder_admin()) with check (schluessel = 'pflegeplan_mail' and ist_buero_oder_admin());
