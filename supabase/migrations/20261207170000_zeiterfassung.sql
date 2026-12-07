-- Zeiterfassung «Zeit» (ersetzt TimeRocket), 2026-12-07
-- Handy: Beginn/Ende + Znüni/Mittag pro Tag. Absenzen kommen aus dem Planer (planer_einsatz art 'absenz').
-- Büro: Anstellung (Pensum-Verlauf, Soll pro Wochentag), Startsaldo, Korrekturen, Jahresabschluss.
-- Rechte: neues Tool 'zeit', Schalter 'verwalten' (Büro) = alle Personen sehen und ändern. Eigene Zeiten darf jede/r.

alter table benutzer add column if not exists austritt date;

-- Wie wirkt eine Abwesenheit auf die Zeit?
--   ferien      = Soll gilt als erfüllt, zieht Ferientage
--   bezahlt     = Soll gilt als erfüllt (Krank, Unfall, Militär, Schule …)
--   kompensation= Soll bleibt, nichts gearbeitet → Saldo sinkt (Frei = Überzeit kompensieren)
--   unbezahlt   = Soll fällt weg
alter table planer_absenz_typ add column if not exists zeit_wirkung text not null default 'bezahlt'
  check (zeit_wirkung in ('ferien', 'bezahlt', 'kompensation', 'unbezahlt'));
update planer_absenz_typ set zeit_wirkung = 'ferien' where name ilike 'Ferien%';
update planer_absenz_typ set zeit_wirkung = 'kompensation' where name ilike 'Frei%';

-- Anstellung: ab Datum gilt Pensum + Soll pro Wochentag (Minuten)
create table if not exists zeit_anstellung (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references benutzer(id) on delete cascade,
  ab date not null,
  pensum numeric(5,1) not null default 100,
  min_mo int not null default 504, min_di int not null default 504, min_mi int not null default 504,
  min_do int not null default 504, min_fr int not null default 504, min_sa int not null default 0,
  ferien_wochen numeric(3,1),            -- leer = automatisch (5, ab dem Jahr mit 50 Jahren 6)
  notiz text,
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid(),
  unique (benutzer_id, ab)
);

-- Ein Arbeitstag
create table if not exists zeit_tag (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references benutzer(id) on delete cascade,
  tag date not null,
  beginn time not null,
  ende time not null,
  znueni_min int not null default 0,
  mittag_min int not null default 0,
  notiz text,
  erfasst_von uuid default auth.uid(),
  geaendert_am timestamptz not null default now(),
  unique (benutzer_id, tag)
);

-- Startsaldo (aus TimeRocket) und Korrekturen; Notiz ist Pflicht
create table if not exists zeit_korrektur (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references benutzer(id) on delete cascade,
  datum date not null,
  art text not null default 'korrektur' check (art in ('start', 'korrektur')),
  std_min int not null default 0,
  ferien_tage numeric(5,2) not null default 0,
  notiz text not null check (length(trim(notiz)) > 0),
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid()
);

-- Jahresabschluss: Büro schliesst ab (Jahr gesperrt), Mitarbeiter/in bestätigt «Stimmt so»
create table if not exists zeit_abschluss (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references benutzer(id) on delete cascade,
  jahr int not null,
  saldo_min int not null,
  ferien_rest numeric(5,2) not null,
  buero_am timestamptz not null default now(),
  buero_von uuid default auth.uid(),
  ma_am timestamptz,
  ma_name text,
  unique (benutzer_id, jahr)
);

create index if not exists zeit_tag_b_tag on zeit_tag (benutzer_id, tag);
create index if not exists zeit_korrektur_b on zeit_korrektur (benutzer_id, datum);

-- Wer darf alles sehen/ändern?
create or replace function zeit_buero() returns boolean language sql stable security definer set search_path = public as $$
  select recht_wert('zeit', 'verwalten', 'an') = 'J' and ist_eingeloggter_benutzer();
$$;

-- Gesperrtes Jahr (Abschluss vorhanden) nicht mehr ändern
create or replace function zeit_tag_sperre() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  if exists (select 1 from zeit_abschluss a where a.benutzer_id = r.benutzer_id and a.jahr = extract(year from r.tag)::int) then
    raise exception 'Das Jahr % ist abgeschlossen.', extract(year from r.tag)::int;
  end if;
  if tg_op = 'UPDATE' and old.tag <> new.tag and exists (select 1 from zeit_abschluss a where a.benutzer_id = old.benutzer_id and a.jahr = extract(year from old.tag)::int) then
    raise exception 'Das Jahr % ist abgeschlossen.', extract(year from old.tag)::int;
  end if;
  if tg_op <> 'DELETE' then new.geaendert_am := now(); new.erfasst_von := auth.uid(); end if;
  return r;
end $$;
drop trigger if exists zeit_tag_sperre on zeit_tag;
create trigger zeit_tag_sperre before insert or update or delete on zeit_tag for each row execute function zeit_tag_sperre();

alter table zeit_anstellung enable row level security;
alter table zeit_tag enable row level security;
alter table zeit_korrektur enable row level security;
alter table zeit_abschluss enable row level security;

drop policy if exists zeit_anstellung_lesen on zeit_anstellung;
drop policy if exists zeit_anstellung_buero on zeit_anstellung;
create policy zeit_anstellung_lesen on zeit_anstellung for select using (benutzer_id = auth.uid() or zeit_buero());
create policy zeit_anstellung_buero on zeit_anstellung for all using (zeit_buero()) with check (zeit_buero());

drop policy if exists zeit_tag_lesen on zeit_tag;
drop policy if exists zeit_tag_schreiben on zeit_tag;
create policy zeit_tag_lesen on zeit_tag for select using (benutzer_id = auth.uid() or zeit_buero());
create policy zeit_tag_schreiben on zeit_tag for all using (benutzer_id = auth.uid() or zeit_buero()) with check (benutzer_id = auth.uid() or zeit_buero());

drop policy if exists zeit_korrektur_lesen on zeit_korrektur;
drop policy if exists zeit_korrektur_buero on zeit_korrektur;
create policy zeit_korrektur_lesen on zeit_korrektur for select using (benutzer_id = auth.uid() or zeit_buero());
create policy zeit_korrektur_buero on zeit_korrektur for all using (zeit_buero()) with check (zeit_buero());

drop policy if exists zeit_abschluss_lesen on zeit_abschluss;
drop policy if exists zeit_abschluss_buero on zeit_abschluss;
create policy zeit_abschluss_lesen on zeit_abschluss for select using (benutzer_id = auth.uid() or zeit_buero());
create policy zeit_abschluss_buero on zeit_abschluss for all using (zeit_buero()) with check (zeit_buero());

-- Mitarbeiter/in bestätigt den eigenen Jahresabschluss
create or replace function zeit_bestaetigen(p_jahr int) returns void language plpgsql security definer set search_path = public as $$
begin
  update zeit_abschluss set ma_am = now(),
    ma_name = (select coalesce(nullif(anzeigename, ''), email) from benutzer where id = auth.uid())
  where benutzer_id = auth.uid() and jahr = p_jahr and ma_am is null;
  if not found then raise exception 'Kein offener Abschluss für %.', p_jahr; end if;
end $$;
grant execute on function zeit_bestaetigen(int) to authenticated;

-- Rechte: Büro verwaltet, Tool vorerst nur fürs Büro sichtbar (für alle einschalten: Gruppen & Rechte › Zeit)
insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert)
select g.id, 'zeit', 'verwalten', 'an', case when g.schluessel = 'buero' then 'J' else 'N' end from recht_gruppe g where not g.ist_admin
on conflict do nothing;
insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert)
select g.id, 'zeit', '_tool', 'sichtbar', case when g.schluessel = 'buero' then 'J' else 'N' end from recht_gruppe g where not g.ist_admin
on conflict do nothing;
