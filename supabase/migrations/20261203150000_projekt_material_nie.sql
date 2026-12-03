-- Material-Fenster der Projekte (2026-12-03): «nie mehr vorschlagen» pro Zeilentext oder pro Lieferant (gilt für alle)
create table if not exists public.projekt_material_nie (
  id uuid primary key default gen_random_uuid(),
  art text not null check (art in ('text', 'lieferant')),
  wert text not null,
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now(),
  unique (art, wert)
);
alter table public.projekt_material_nie enable row level security;
drop policy if exists projekt_material_nie_voll on public.projekt_material_nie;
create policy projekt_material_nie_voll on public.projekt_material_nie for all using (ist_eingeloggter_benutzer()) with check (ist_eingeloggter_benutzer());
