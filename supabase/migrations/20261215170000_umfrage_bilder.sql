-- Umfragen (2026-12-15): Bilder zu Auswahl-Antworten (Foto + Beschrieb pro Antwort). Privater Speicher, lesen alle Angemeldeten, schreiben Büro.
insert into storage.buckets (id, name, public) values ('umfrage', 'umfrage', false) on conflict (id) do nothing;
drop policy if exists umfrage_lesen on storage.objects;
create policy umfrage_lesen on storage.objects for select to authenticated using (bucket_id = 'umfrage');
drop policy if exists umfrage_buero on storage.objects;
create policy umfrage_buero on storage.objects for all to authenticated using (bucket_id = 'umfrage' and ist_buero_oder_admin()) with check (bucket_id = 'umfrage' and ist_buero_oder_admin());
