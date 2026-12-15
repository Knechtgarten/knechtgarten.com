-- Notfallkarte (2026-12-15): Einstellung «notfall» in app_einstellung (Firmen-Notfallnummern, Erste-Hilfe-Material, Spitäler mit Notfall).
-- Lesen: alle Eingeloggten (bestehende Policy). Schreiben: Büro/Admin nur für diesen Schlüssel.
drop policy if exists app_einstellung_notfall_buero on public.app_einstellung;
create policy app_einstellung_notfall_buero on public.app_einstellung for all to authenticated
  using (schluessel = 'notfall' and ist_buero_oder_admin()) with check (schluessel = 'notfall' and ist_buero_oder_admin());
