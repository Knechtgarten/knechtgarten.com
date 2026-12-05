-- «Im Garten»: was beim Kunden steht (Pool, Biopool, Teich, Bewässerung, Hecke …), unabhängig vom Pflege-Abo (Stefan 2026-12-05)
-- anlage_typ = einstellbare Knopf-Liste (Name, Art, Palettenfarbe), kunde_anlage = Eintrag pro Kunde/Objekt
create table if not exists public.anlage_typ (
  id text primary key,
  name text not null,
  art text not null default 'notiz' check (art in ('wasser', 'bewaesserung', 'notiz')), -- wasser = Felder wie Excel «Kunden Wasseranlagen»
  farbe text not null default 'blau',            -- Familie aus KG.palette
  sortierung int not null default 0,
  aktiv boolean not null default true
);
create table if not exists public.kunde_anlage (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid not null references public.kunde(id) on delete cascade,
  objekt_id uuid references public.kunde_objekt(id) on delete cascade,
  typ_id text not null references public.anlage_typ(id) on update cascade,
  werte jsonb not null default '{}'::jsonb,
  notiz text,
  quelle text,                                   -- z. B. 'excel_wasseranlagen'
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now()
);
create unique index if not exists kunde_anlage_eins on public.kunde_anlage (kunde_id, coalesce(objekt_id, '00000000-0000-0000-0000-000000000000'::uuid), typ_id);
create index if not exists kunde_anlage_typ on public.kunde_anlage (typ_id);

alter table public.anlage_typ enable row level security;
alter table public.kunde_anlage enable row level security;
drop policy if exists anlage_typ_lesen on public.anlage_typ;
create policy anlage_typ_lesen on public.anlage_typ for select using (ist_eingeloggter_benutzer());
drop policy if exists anlage_typ_schreiben on public.anlage_typ;
create policy anlage_typ_schreiben on public.anlage_typ for all using (recht_darf('pflege', 'kunden', 'bearbeiten')) with check (recht_darf('pflege', 'kunden', 'bearbeiten'));
drop policy if exists kunde_anlage_lesen on public.kunde_anlage;
create policy kunde_anlage_lesen on public.kunde_anlage for select using (ist_eingeloggter_benutzer());
drop policy if exists kunde_anlage_schreiben on public.kunde_anlage;
create policy kunde_anlage_schreiben on public.kunde_anlage for all using (recht_darf('pflege', 'kunden', 'bearbeiten')) with check (recht_darf('pflege', 'kunden', 'bearbeiten'));

insert into public.anlage_typ (id, name, art, farbe, sortierung) values
  ('pool', 'Pool', 'wasser', 'blau', 10),
  ('biopool', 'Biopool', 'wasser', 'petrol', 20),
  ('teich', 'Teich / Fischteich', 'wasser', 'gruen', 30),
  ('bewaesserung', 'Bewässerung', 'bewaesserung', 'violett', 40),
  ('hecke', 'Hecke', 'notiz', 'oliv', 50),
  ('solitaerbaum', 'Solitärbaum', 'notiz', 'erde', 60),
  ('obstbaeume', 'Obstbäume', 'notiz', 'orange', 70),
  ('rasenroboter', 'Rasenroboter', 'notiz', 'gold', 80)
on conflict (id) do nothing;

select count(*) typen from public.anlage_typ;
