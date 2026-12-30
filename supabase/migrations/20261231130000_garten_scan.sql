-- Gartenscan: Film vom Garten (360-Grad-Kamera oder Handy) → fotorealistisches 3D, liegt beim Kunden. Gerechnet wird bei Splat3D (Function gartenscan).
create table if not exists public.garten_scan (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid not null references public.kunde(id) on delete restrict,
  objekt_id uuid references public.kunde_objekt(id) on delete set null,
  name text not null default 'Garten',
  status text not null default 'laedt' check (status in ('laedt','rechnet','bereit','fehler')),
  dienst text not null default 'splat3d',          -- splat3d | datei (fertige 3D-Datei selber geladen)
  dienst_id text,                                  -- scene_id beim Dienst
  fortschritt int not null default 0,
  meldung text not null default '',
  datei text,                                      -- Pfad im privaten Speicher «garten-scan»
  groesse bigint,
  lage jsonb not null default '{}'::jsonb,         -- Ausrichtung und Massstab: {a,b,c: Punkte im Scan, laenge, kontrolle}
  notiz text not null default '',
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
create index if not exists garten_scan_kunde_idx on public.garten_scan(kunde_id);
create index if not exists garten_scan_objekt_idx on public.garten_scan(objekt_id);
alter table public.garten_scan enable row level security;
revoke all on public.garten_scan from anon;
grant select, insert, update, delete on public.garten_scan to authenticated, service_role;
drop policy if exists garten_scan_buero on public.garten_scan;
create policy garten_scan_buero on public.garten_scan for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
insert into storage.buckets(id, name, public) values ('garten-scan', 'garten-scan', false) on conflict (id) do nothing;
drop policy if exists garten_scan_datei_buero on storage.objects;
create policy garten_scan_datei_buero on storage.objects for all to authenticated using (bucket_id = 'garten-scan' and ist_buero_oder_admin()) with check (bucket_id = 'garten-scan' and ist_buero_oder_admin());
