-- Planer: «Reserviert Kleinaufträge» (Stefan 2026-12-09) – grauer Rahmen in der Zeile einer Person,
-- reine Markierung ohne Logik: dort nur kurze Aufträge von Bestandeskunden einplanen. Löschen genügt (kein Text).
create table if not exists public.planer_sperre (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.planer_person(id) on delete cascade,
  beginn timestamptz not null,
  ende timestamptz not null,
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now()
);
create index if not exists planer_sperre_person_idx on public.planer_sperre (person_id, beginn);
alter table public.planer_sperre enable row level security;
drop policy if exists planer_sperre_voll on public.planer_sperre;
create policy planer_sperre_voll on public.planer_sperre for all to authenticated using (ist_eingeloggter_benutzer()) with check (ist_eingeloggter_benutzer());
alter publication supabase_realtime add table public.planer_sperre;
