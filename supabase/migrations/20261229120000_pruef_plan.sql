-- Prüfplan (Planungs-Workflow): Flächen, Masse und relative Höhen pro Kunde; vorerst nur Administrator
create table if not exists public.pruef_plan (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid not null references public.kunde(id) on delete restrict,
  name text not null default 'Gartenplan',
  grundlage jsonb not null default '{}'::jsonb,   -- Parzelle, Umrechnung nach LV95, Luftbild, Nachbargebäude
  daten jsonb not null default '{}'::jsonb,       -- Flächen, Höhen, Rückfragen, sichtbare Masse (Meter)
  skizze text,                                    -- Handskizze als Bild (data:-URL)
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
create index if not exists pruef_plan_kunde_idx on public.pruef_plan(kunde_id);
alter table public.pruef_plan enable row level security;
revoke all on public.pruef_plan from anon;
grant select, insert, update, delete on public.pruef_plan to authenticated, service_role;
drop policy if exists pruef_plan_admin on public.pruef_plan;
create policy pruef_plan_admin on public.pruef_plan for all to authenticated using (ist_admin()) with check (ist_admin());
