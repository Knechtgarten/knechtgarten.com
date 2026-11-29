-- Infos an Mitarbeitende: Fotos und Dokumente anhängen (2026-11-29)
-- anhaenge = [{ name, pfad, typ, groesse }], Dateien im privaten Bucket «mitarbeiter-info» (Pfad: <info_id>/<zeit>_<name>)
alter table mitarbeiter_info add column if not exists anhaenge jsonb not null default '[]'::jsonb;

insert into storage.buckets (id, name, public) values ('mitarbeiter-info', 'mitarbeiter-info', false)
  on conflict (id) do nothing;

drop policy if exists mitarbeiter_info_datei_lesen on storage.objects;
create policy mitarbeiter_info_datei_lesen on storage.objects for select to authenticated
  using (bucket_id = 'mitarbeiter-info' and ist_eingeloggter_benutzer());

drop policy if exists mitarbeiter_info_datei_hochladen on storage.objects;
create policy mitarbeiter_info_datei_hochladen on storage.objects for insert to authenticated
  with check (bucket_id = 'mitarbeiter-info' and recht_darf('verw', 'infos', 'erstellen'));

drop policy if exists mitarbeiter_info_datei_loeschen on storage.objects;
create policy mitarbeiter_info_datei_loeschen on storage.objects for delete to authenticated
  using (bucket_id = 'mitarbeiter-info' and recht_darf('verw', 'infos', 'erstellen'));

notify pgrst, 'reload schema';
