-- Umfragen (2026-12-10): Mini-Tool für Kleiderbestellung, Firmenessen, Firmenausflug und eigene Umfragen.
-- Büro/Admin erstellt, Mitarbeitende beantworten im Tool (Balken auf dem Handy). Alle haben ein Login (ausser Schnupper/Temporär).

create table if not exists public.umfrage (
  id uuid primary key default gen_random_uuid(),
  titel text not null,
  vorlage text not null check (vorlage in ('kleider', 'essen', 'ausflug', 'eigen')),
  datum date,                         -- Anlass (Essen, Ausflug); bei Kleidern leer
  frist date,                         -- bis dann kann man antworten/ändern
  hinweis text,                       -- Text für alle
  einstellung jsonb not null default '{}'::jsonb,   -- Menüs, Begleitung, Kleider-Artikel, eigene Fragen …
  teilnehmer uuid[] not null default '{}',          -- benutzer.id
  erinnert uuid[] not null default '{}',            -- wer erinnert wurde (Balken wird rot)
  status text not null default 'laeuft' check (status in ('laeuft', 'abgeschlossen')),
  uebernommen_am timestamptz,         -- Kleider: in die Kleider-Ausgabe übernommen
  erstellt_von uuid default auth.uid(),
  erstellt_am timestamptz not null default now()
);

create table if not exists public.umfrage_antwort (
  id uuid primary key default gen_random_uuid(),
  umfrage_id uuid not null references public.umfrage(id) on delete cascade,
  benutzer_id uuid not null references public.benutzer(id) on delete cascade,
  antwort jsonb not null default '{}'::jsonb,
  am timestamptz not null default now(),
  unique (umfrage_id, benutzer_id)
);
create index if not exists umfrage_antwort_umfrage_idx on public.umfrage_antwort(umfrage_id);

alter table public.umfrage enable row level security;
alter table public.umfrage_antwort enable row level security;

drop policy if exists umfrage_lesen on public.umfrage;
create policy umfrage_lesen on public.umfrage for select to authenticated
  using (ist_buero_oder_admin() or auth.uid() = any(teilnehmer));
drop policy if exists umfrage_schreiben on public.umfrage;
create policy umfrage_schreiben on public.umfrage for all to authenticated
  using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());

drop policy if exists umfrage_antwort_lesen on public.umfrage_antwort;
create policy umfrage_antwort_lesen on public.umfrage_antwort for select to authenticated
  using (ist_buero_oder_admin() or benutzer_id = auth.uid());
drop policy if exists umfrage_antwort_buero on public.umfrage_antwort;
create policy umfrage_antwort_buero on public.umfrage_antwort for all to authenticated
  using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
-- eigene Antwort: nur solange die Umfrage läuft und die Frist nicht vorbei ist
drop policy if exists umfrage_antwort_eigen on public.umfrage_antwort;
create policy umfrage_antwort_eigen on public.umfrage_antwort for insert to authenticated
  with check (benutzer_id = auth.uid() and exists (select 1 from public.umfrage u where u.id = umfrage_id
    and auth.uid() = any(u.teilnehmer) and u.status = 'laeuft' and (u.frist is null or u.frist >= current_date)));
drop policy if exists umfrage_antwort_eigen_upd on public.umfrage_antwort;
create policy umfrage_antwort_eigen_upd on public.umfrage_antwort for update to authenticated
  using (benutzer_id = auth.uid())
  with check (benutzer_id = auth.uid() and exists (select 1 from public.umfrage u where u.id = umfrage_id
    and auth.uid() = any(u.teilnehmer) and u.status = 'laeuft' and (u.frist is null or u.frist >= current_date)));

-- Teilnehmer-Auswahl im Büro: Name + Gruppe aller aktiven Logins (ohne Platzhalter)
create or replace function public.umfrage_personen()
returns table (id uuid, name text, gruppe_id uuid, gruppe text, kleider jsonb)
language sql security definer stable set search_path = public as $$
  select b.id, coalesce(nullif(b.name_dokumente, ''), b.anzeigename, b.email), b.recht_gruppe_id, g.name, coalesce(b.kleider, '{}'::jsonb)
  from benutzer b left join recht_gruppe g on g.id = b.recht_gruppe_id
  where ist_buero_oder_admin() and coalesce(b.aktiv, true) and not coalesce(b.ist_platzhalter, false)
    and (b.austritt is null or b.austritt >= current_date)
  order by 2;
$$;
grant execute on function public.umfrage_personen() to authenticated;
