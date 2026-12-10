-- Bildungsbericht (2026-12-10): Umfrage-Vorlage «bildung». Vorarbeiter beurteilen auf dem Handy (Abschnitte 1–4, A–D),
-- der Lehrling beurteilt die Ausbildung (Abschnitt 7). Zusammenzug + fertiger Bericht im Browser, hinterlegt beim Lehrling.

alter table public.umfrage drop constraint if exists umfrage_vorlage_check;
alter table public.umfrage add constraint umfrage_vorlage_check check (vorlage in ('kleider', 'essen', 'ausflug', 'eigen', 'bildung'));

-- fertiger Bericht (nur Büro): Durchschnitt überschrieben, Abschnitte 5–12; einstellung der Umfrage hat lernender/semester
create table if not exists public.bildungsbericht (
  umfrage_id uuid primary key references public.umfrage(id) on delete cascade,
  lernender_id uuid not null references public.benutzer(id) on delete cascade,
  semester int not null check (semester between 1 and 8),
  daten jsonb not null default '{}'::jsonb,
  besprochen_am date,
  geaendert_am timestamptz not null default now()
);
create index if not exists bildungsbericht_lernender_idx on public.bildungsbericht(lernender_id);
alter table public.bildungsbericht enable row level security;
drop policy if exists bildungsbericht_buero on public.bildungsbericht;
create policy bildungsbericht_buero on public.bildungsbericht for all to authenticated
  using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());

-- Personenauswahl mit Merkmalen (Lernende, Vorarbeiter …)
drop function if exists public.umfrage_personen();
create or replace function public.umfrage_personen()
returns table (id uuid, name text, gruppe_id uuid, gruppe text, kleider jsonb, ohne_login boolean, merkmale text[])
language sql security definer stable set search_path = public as $$
  select b.id, coalesce(nullif(b.name_dokumente, ''), b.anzeigename, b.email), b.recht_gruppe_id, g.name, coalesce(b.kleider, '{}'::jsonb), coalesce(b.ist_platzhalter, false),
         coalesce((select array_agg(m.schluessel) from benutzer_merkmal bm join merkmal m on m.id = bm.merkmal_id where bm.benutzer_id = b.id and m.schluessel is not null), '{}')
  from benutzer b left join recht_gruppe g on g.id = b.recht_gruppe_id
  where ist_buero_oder_admin() and coalesce(b.aktiv, true)
    and (b.austritt is null or b.austritt >= current_date)
  order by 2;
$$;
grant execute on function public.umfrage_personen() to authenticated;
