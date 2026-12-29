-- Pflanzen & Material: Materialien mit Grössen und Fotos, Zusammenstellungen für Kunden (PDF). Der Prüfplan holt die Typen später von hier.
create table if not exists public.material (
  id uuid primary key default gen_random_uuid(),
  gruppe text not null check (gruppe in ('mauer','belag','kies','gefaess','moebel','leuchte')),
  name text not null check (length(btrim(name)) > 0),
  groessen text[] not null default '{}',          -- Auswahl beim Einsetzen: Schichthöhe, Plattenmass, Körnung …
  details jsonb not null default '{}'::jsonb,     -- freiwillig: steinlaenge, muster, material
  kundentext text not null default '',
  notiz text not null default '',                 -- nur intern
  fotos jsonb not null default '[]'::jsonb,       -- [{pfad, quelle: eigen|lieferant|intern, farben: [hex]}], erstes = Hauptfoto
  artikel_id uuid references public.artikel(id) on delete set null,
  archiv boolean not null default false,          -- gelöscht, aber noch in Zusammenstellungen verwendet
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
create table if not exists public.kunde_auswahl (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid not null references public.kunde(id) on delete restrict,
  name text not null default 'Materialkonzept',
  positionen jsonb not null default '[]'::jsonb,  -- [{m: material_id, groesse, text}] in Reihenfolge
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
create index if not exists kunde_auswahl_kunde_idx on public.kunde_auswahl(kunde_id);
alter table public.material enable row level security;
alter table public.kunde_auswahl enable row level security;
revoke all on public.material, public.kunde_auswahl from anon;
grant select, insert, update, delete on public.material, public.kunde_auswahl to authenticated, service_role;
drop policy if exists material_buero on public.material;
create policy material_buero on public.material for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
drop policy if exists kunde_auswahl_buero on public.kunde_auswahl;
create policy kunde_auswahl_buero on public.kunde_auswahl for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('material', 'material', false, 10485760, array['image/jpeg']) on conflict (id) do nothing;
drop policy if exists material_datei_buero on storage.objects;
create policy material_datei_buero on storage.objects for all to authenticated using (bucket_id = 'material' and ist_buero_oder_admin()) with check (bucket_id = 'material' and ist_buero_oder_admin());
