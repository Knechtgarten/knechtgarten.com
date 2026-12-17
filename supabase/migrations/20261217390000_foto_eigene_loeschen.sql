-- Kundenfotos (Stefan 2026-12-17): am Handy nur noch eigene Fotos vom selben Tag löschen, ordnen/löschen sonst am Computer.
-- erstellt_am = Zeitpunkt des Hochladens (aufgenommen_am ist das Datum des Bildes). Alte Fotos bleiben leer.
alter table public.pflege_foto add column if not exists erstellt_am timestamptz;
alter table public.pflege_foto alter column erstellt_am set default now();
create or replace function public.ist_heute(t timestamptz) returns boolean language sql stable set search_path to 'public' as $$
  select coalesce((t at time zone 'Europe/Zurich')::date = (now() at time zone 'Europe/Zurich')::date, false) $$;
create or replace function public.foto_bearbeiten_darf() returns boolean language sql stable security definer set search_path to 'public' as $$
  select recht_darf('pflege','jahresplan','bearbeiten') or recht_darf('pflege','kunden','bearbeiten') or recht_darf('plan','einsaetze','bearbeiten') or recht_darf('offerten','kunden','bearbeiten') $$;
drop policy if exists pflege_foto_eigene_heute_weg on public.pflege_foto;
create policy pflege_foto_eigene_heute_weg on public.pflege_foto for delete using (erstellt_von = (select auth.uid()) and ist_heute(erstellt_am));
-- Dateien: bisher durfte jede angemeldete Person jede Foto-Datei löschen oder überschreiben
alter policy "pflege-fotos loeschen" on storage.objects using (bucket_id = 'pflege-fotos' and ((select public.foto_bearbeiten_darf()) or (owner_id = (select auth.uid())::text and public.ist_heute(created_at))));
alter policy "pflege-fotos aktualisieren" on storage.objects using (bucket_id = 'pflege-fotos' and ((select public.foto_bearbeiten_darf()) or (owner_id = (select auth.uid())::text and public.ist_heute(created_at))));
