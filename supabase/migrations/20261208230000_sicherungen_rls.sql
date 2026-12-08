-- Sicherungstabellen (create table as …) hatten keinen Zugriffsschutz: Supabase-Warnung «rls_disabled_in_public» (2026-12-08).
-- RLS ohne Regeln = über die App/API niemand, nur direkt per SQL.
alter table public.pflege_kunde_arbeit_sich_20261206_allein enable row level security;
alter table public.sich_pflege_arbeit_planwert_20261208 enable row level security;
alter table public.sich_pflege_kunde_arbeit_planwert_20261208 enable row level security;
