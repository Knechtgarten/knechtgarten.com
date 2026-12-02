-- Kontakte Etappe 1 (2026-12-02): «Neuer Kontakt» mit Kunde / Lieferant / Mitarbeitende,
-- Personal-Kachel (AHV-Nr.) und Kleider-Kachel bei Mitarbeitenden.

alter table public.benutzer add column if not exists ahv_nr text;
alter table public.benutzer add column if not exists kleider jsonb not null default '{}'::jsonb;
comment on column public.benutzer.ahv_nr is 'AHV-Nummer (756.xxxx.xxxx.xx), nur Büro/Admin und die Person selbst sehen sie (RLS benutzer)';
comment on column public.benutzer.kleider is 'Kleidergrössen: {tshirt, pullover, jacke, hose, schuhe, handschuhe, notiz}';

-- Gleiche Person/Firma in mehreren Rollen (z. B. Mitarbeitende ist auch Kunde).
-- typ: kunde | lieferant | benutzer. Lose Verknüpfungen (Familie usw.) folgen in Etappe 3.
create table if not exists public.kontakt_verknuepfung (
  id uuid primary key default gen_random_uuid(),
  a_typ text not null check (a_typ in ('kunde','lieferant','benutzer')),
  a_id uuid not null,
  b_typ text not null check (b_typ in ('kunde','lieferant','benutzer')),
  b_id uuid not null,
  art text not null default 'gleich',
  notiz text,
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid(),
  unique (a_typ, a_id, b_typ, b_id, art)
);
create index if not exists kontakt_verknuepfung_a on public.kontakt_verknuepfung (a_typ, a_id);
create index if not exists kontakt_verknuepfung_b on public.kontakt_verknuepfung (b_typ, b_id);
alter table public.kontakt_verknuepfung enable row level security;
drop policy if exists kontakt_verknuepfung_lesen on public.kontakt_verknuepfung;
create policy kontakt_verknuepfung_lesen on public.kontakt_verknuepfung for select to authenticated using (true);
drop policy if exists kontakt_verknuepfung_schreiben on public.kontakt_verknuepfung;
create policy kontakt_verknuepfung_schreiben on public.kontakt_verknuepfung for all to authenticated
  using (public.ist_buero_oder_admin()) with check (public.ist_buero_oder_admin());
