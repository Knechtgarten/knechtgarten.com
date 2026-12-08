-- Verlauf (2026-12-08): im Planer sieht nur der Admin fremde Änderungen, alle anderen nur ihre eigenen.
-- Offerten und Pflegekarten bleiben offen: dort braucht «auf Stand X zurücksetzen» auch die Änderungen der Kollegen.
drop policy if exists verlauf_lesen on public.verlauf;
create policy verlauf_lesen on public.verlauf for select to authenticated
  using (ist_eingeloggter_benutzer() and (ist_admin() or benutzer_id = auth.uid() or bereich <> 'planer'));
