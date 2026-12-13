-- Pläne & Bewill. (2026-12-13): Pläne online ansehen für die Zustimmungserklärung.
-- Jeder Nachbar bekommt pro Planfassung einen eigenen kurzen Code (knechtgarten.com/p/<code>, QR auf der Erklärung).
-- Öffnen und Herunterladen werden protokolliert (wer = Code, wann, welche Datei). Öffentlicher Zugriff nur über die Edge Function «planlink».
create table if not exists public.bew_planlink (
  code text primary key check (code ~ '^[A-Z2-9]{7}$'),
  bewilligung_id uuid not null references public.bewilligung(id) on delete cascade,
  nachbar_id text not null,
  plaene jsonb not null default '[]'::jsonb,      -- [{ k, titel, pfad, name, datum, pruef }]
  signatur text not null,                          -- Prüfcodes zusammen: gleiche Fassung = gleicher Code
  erstellt_am timestamptz not null default now(),
  unique (bewilligung_id, nachbar_id, signatur)
);
create table if not exists public.bew_planlink_log (
  id bigserial primary key,
  code text not null references public.bew_planlink(code) on delete cascade,
  am timestamptz not null default now(),
  art text not null default 'geoeffnet',           -- geoeffnet | download
  datei text,
  geraet text
);
create index if not exists bew_planlink_log_code on public.bew_planlink_log(code, am desc);
alter table public.bew_planlink enable row level security;
alter table public.bew_planlink_log enable row level security;
drop policy if exists bew_planlink_buero on public.bew_planlink;
create policy bew_planlink_buero on public.bew_planlink for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
drop policy if exists bew_planlink_log_lesen on public.bew_planlink_log;
create policy bew_planlink_log_lesen on public.bew_planlink_log for select to authenticated using (ist_buero_oder_admin());
