-- Checkliste im Pendenz-Fenster (2026-12-09): Punkte mit Abhaken + Priorität gelb/rot
create table if not exists public.pendenz_punkt (
  id uuid primary key default gen_random_uuid(),
  pendenz_id uuid not null references public.pendenz(id) on delete cascade,
  text text not null default '',
  erledigt boolean not null default false,
  prio text check (prio in ('gelb','rot')),
  sortierung double precision not null default 0,
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now()
);
create index if not exists pendenz_punkt_pendenz_idx on public.pendenz_punkt (pendenz_id);
alter table public.pendenz_punkt enable row level security;
drop policy if exists pendenz_punkt_voll on public.pendenz_punkt;
create policy pendenz_punkt_voll on public.pendenz_punkt for all to authenticated
  using (ist_eingeloggter_benutzer()) with check (ist_eingeloggter_benutzer());
