-- Einzelne Personen dürfen schon vor dem Ende der Testphase im Planer ändern (2026-12-18, Cornelia Hirschi)
alter table benutzer add column if not exists testphase_frei boolean not null default false;
create or replace function public.planer_schreiben_frei() returns boolean language sql stable security definer set search_path to 'public' as $$
  select ist_buero_oder_admin() or coalesce(now() >= testphase_ende(), true)
    or exists (select 1 from benutzer where id = auth.uid() and aktiv and testphase_frei) $$;
update benutzer set testphase_frei = true where id = 'eb86344f-5b9c-469b-aaff-e865e1f506c3';
