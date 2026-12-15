-- Pflegekategorien (2026-12-15): Standardarbeit «Pflege» (Gartenpflege, ohne Standardwochen) auflösen.
-- Alle Kunden-Arbeiten werden zu Einzelarbeiten «Pflege» (Zeit, Planungswert, fixe Tage, Zuständig bleiben), danach Standardarbeit löschen.
create table if not exists public.sich_pflege_kunde_arbeit_20261215 as
  select * from public.pflege_kunde_arbeit where arbeit_id = 'c080397a-d81f-4f0e-a4ce-be3bccff424b';
alter table public.sich_pflege_kunde_arbeit_20261215 enable row level security;
create table if not exists public.sich_pflege_arbeit_20261215 as
  select * from public.pflege_arbeit where id = 'c080397a-d81f-4f0e-a4ce-be3bccff424b';
alter table public.sich_pflege_arbeit_20261215 enable row level security;

update public.pflege_kunde_arbeit ka
   set arbeit_id = null,
       titel = coalesce(nullif(ka.titel, ''), 'Pflege'),
       dauer_min = coalesce(ka.dauer_min, 300),
       plan_wert = coalesce(ka.plan_wert, '0.5'),
       allein = coalesce(ka.allein, false)
 where ka.arbeit_id = 'c080397a-d81f-4f0e-a4ce-be3bccff424b';

delete from public.pflege_arbeit where id = 'c080397a-d81f-4f0e-a4ce-be3bccff424b';
