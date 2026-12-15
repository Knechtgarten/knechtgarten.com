-- Arbeitssicherheit (2026-12-15): Kurse (intern/extern) und SUVA-Besuche, Teilnahme pro Planer-Person.
-- Anzeige im Einsatzplaner, Reiter «Sicherheit» (nur Büro). Handy-Quittung folgt (quittiert_am).
create table if not exists public.as_kurs (
  id uuid primary key default gen_random_uuid(),
  art text not null default 'intern' check (art in ('intern','extern','suva')),
  titel text not null,
  von date not null,
  bis date,
  referent text,
  ort text,
  inhalt text,
  wiederholen_jahre smallint check (wiederholen_jahre between 1 and 10),
  link text,                       -- z. B. Pendenzen-Liste der Massnahmen (SUVA-Besuch)
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid()
);
create table if not exists public.as_teilnahme (
  id uuid primary key default gen_random_uuid(),
  kurs_id uuid not null references public.as_kurs(id) on delete cascade,
  person_id uuid not null references public.planer_person(id) on delete cascade,
  teilgenommen boolean not null default true,
  quittiert_am timestamptz,
  ausweis_pfad text,
  gueltig_bis date,
  notiz text,
  unique (kurs_id, person_id)
);
create index if not exists as_teilnahme_person on public.as_teilnahme(person_id);
alter table public.as_kurs enable row level security;
alter table public.as_teilnahme enable row level security;

drop policy if exists as_kurs_buero on public.as_kurs;
create policy as_kurs_buero on public.as_kurs for all to authenticated
  using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
drop policy if exists as_kurs_eigen on public.as_kurs;
create policy as_kurs_eigen on public.as_kurs for select to authenticated
  using (exists (select 1 from public.as_teilnahme t join public.planer_person p on p.id = t.person_id where t.kurs_id = as_kurs.id and p.benutzer_id = auth.uid()));
drop policy if exists as_teilnahme_buero on public.as_teilnahme;
create policy as_teilnahme_buero on public.as_teilnahme for all to authenticated
  using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
drop policy if exists as_teilnahme_eigen on public.as_teilnahme;
create policy as_teilnahme_eigen on public.as_teilnahme for select to authenticated
  using (exists (select 1 from public.planer_person p where p.id = person_id and p.benutzer_id = auth.uid()));

insert into storage.buckets (id, name, public) values ('arbeitssicherheit', 'arbeitssicherheit', false) on conflict (id) do nothing;
drop policy if exists as_datei_buero on storage.objects;
create policy as_datei_buero on storage.objects for all to authenticated
  using (bucket_id = 'arbeitssicherheit' and ist_buero_oder_admin()) with check (bucket_id = 'arbeitssicherheit' and ist_buero_oder_admin());
