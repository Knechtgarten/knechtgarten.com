-- Doku-Tools: Listen (Stefan 2026-12-04)
--   Fotoliste (Kachel «Marketing»): Gärten zum Fotografieren pro Jahr, aus Projekten oder von Hand
--   Geburtstagsliste (Kachel «Mitarbeiter»): liest benutzer.geburtsdatum / ahv_nr, nichts gespeichert

create table if not exists public.fotoliste (
  id uuid primary key default gen_random_uuid(),
  kunde_id uuid references public.kunde(id) on delete set null,
  projekt_id uuid references public.projekt(id) on delete set null,
  jahr integer not null,
  was text,
  prio smallint check (prio in (1, 2, 3)),
  bemerkung text,
  fotografiert_am date,
  sortierung numeric not null default 0,
  erstellt_von uuid references public.benutzer(id) on delete set null,
  erstellt_am timestamptz not null default now()
);
create index if not exists fotoliste_jahr_idx on public.fotoliste (jahr);
alter table public.fotoliste enable row level security;
drop policy if exists fotoliste_voll on public.fotoliste;
create policy fotoliste_voll on public.fotoliste for all using (ist_eingeloggter_benutzer()) with check (ist_eingeloggter_benutzer());

-- Vorlagen-Art «liste» (öffnet doku-liste-live-v1.html?l=<schluessel>)
alter table public.doku_vorlage drop constraint if exists doku_vorlage_art_check;
alter table public.doku_vorlage add constraint doku_vorlage_art_check check (art = any (array['brief', 'abschnitte', 'pdf', 'formular', 'liste']));

do $$
declare o_mark uuid; o_ma uuid;
begin
  select id into o_mark from doku_ordner where name = 'Marketing' limit 1;
  if o_mark is null then
    insert into doku_ordner (name, farbe, sortierung) values ('Marketing', 'gruen', (select coalesce(max(sortierung), 0) + 1 from doku_ordner)) returning id into o_mark;
  end if;
  select id into o_ma from doku_ordner where name = 'Mitarbeiter' limit 1;
  if not exists (select 1 from doku_vorlage where schluessel = 'fotoliste') then
    insert into doku_vorlage (ordner_id, schluessel, name, beschreibung, html, sortierung, art, einstellungen)
    values (o_mark, 'fotoliste', 'Fotoliste', 'Gärten zum Fotografieren, pro Jahr', '', 1, 'liste', '{}'::jsonb);
  end if;
  if o_ma is not null and not exists (select 1 from doku_vorlage where schluessel = 'geburtstage') then
    insert into doku_vorlage (ordner_id, schluessel, name, beschreibung, html, sortierung, art, einstellungen)
    values (o_ma, 'geburtstage', 'Geburtstagsliste', 'Alle Mitarbeitenden, nach Datum', '', 99, 'liste', '{}'::jsonb);
  end if;
end $$;
