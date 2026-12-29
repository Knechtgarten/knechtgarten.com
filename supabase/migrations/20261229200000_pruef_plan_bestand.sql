-- Prüfplan: privater Speicher für Punktwolken und Bestandesfotos, nur Administrator
insert into storage.buckets (id, name, public) values ('pruef-plan', 'pruef-plan', false) on conflict (id) do nothing;
drop policy if exists pruef_plan_datei_admin on storage.objects;
create policy pruef_plan_datei_admin on storage.objects for all to authenticated
  using (bucket_id = 'pruef-plan' and ist_admin()) with check (bucket_id = 'pruef-plan' and ist_admin());
