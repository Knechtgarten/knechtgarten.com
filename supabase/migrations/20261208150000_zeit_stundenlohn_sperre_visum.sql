-- Zeiterfassung Ergänzungen (2026-12-08):
--  * Lohnart Monatslohn / Stundenlohn (Stundenlohn: kein Soll, keine Ferien)
--  * Karenztage bei Krankheit pro Person (leer = Standard aus Einstellungen › Zeit)
--  * Mitarbeitende dürfen nur 8 Tage zurück erfassen/ändern; Büro kann Zeitraum freischalten (3 Tage gültig)
--  * Monatsvisum per Handy: Zeitpunkt + Gerät werden gespeichert

alter table zeit_anstellung add column if not exists lohnart text not null default 'monat' check (lohnart in ('monat', 'stunde'));
alter table zeit_anstellung add column if not exists karenz_tage int check (karenz_tage between 0 and 5);

create table if not exists zeit_freigabe (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references benutzer(id) on delete cascade,
  von date not null,
  bis date not null,
  gueltig_bis timestamptz not null default now() + interval '3 days',
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid()
);
create index if not exists zeit_freigabe_b on zeit_freigabe (benutzer_id, gueltig_bis);

create table if not exists zeit_visum (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references benutzer(id) on delete cascade,
  monat date not null,                 -- erster Tag des Monats
  am timestamptz not null default now(),
  geraet text,                          -- Handy/Browser (User-Agent) als Beleg
  saldo_min int,
  ferien numeric(6,2),
  ist_min int
);
create index if not exists zeit_visum_b on zeit_visum (benutzer_id, monat);

alter table zeit_freigabe enable row level security;
alter table zeit_visum enable row level security;
drop policy if exists zeit_freigabe_lesen on zeit_freigabe;
drop policy if exists zeit_freigabe_buero on zeit_freigabe;
create policy zeit_freigabe_lesen on zeit_freigabe for select using (benutzer_id = auth.uid() or zeit_buero());
create policy zeit_freigabe_buero on zeit_freigabe for all using (zeit_buero()) with check (zeit_buero());
drop policy if exists zeit_visum_lesen on zeit_visum;
drop policy if exists zeit_visum_buero on zeit_visum;
create policy zeit_visum_lesen on zeit_visum for select using (benutzer_id = auth.uid() or zeit_buero());
create policy zeit_visum_buero on zeit_visum for delete using (zeit_buero());

-- Visieren nur über diese Funktion (eigene Person, abgelaufener Monat)
create or replace function zeit_visieren(p_monat date, p_geraet text, p_saldo int, p_ferien numeric, p_ist int) returns void
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_monat)::date;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet.'; end if;
  if m >= date_trunc('month', (now() at time zone 'Europe/Zurich'))::date then raise exception 'Der Monat ist noch nicht vorbei.'; end if;
  insert into zeit_visum (benutzer_id, monat, geraet, saldo_min, ferien, ist_min) values (auth.uid(), m, left(p_geraet, 400), p_saldo, p_ferien, p_ist);
end $$;
grant execute on function zeit_visieren(date, text, int, numeric, int) to authenticated;

-- Sperre: Jahr abgeschlossen (wie bisher) + Mitarbeitende nur 8 Tage zurück (ausser freigeschaltet)
create or replace function zeit_tag_sperre() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; heute date := (now() at time zone 'Europe/Zurich')::date;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  if exists (select 1 from zeit_abschluss a where a.benutzer_id = r.benutzer_id and a.jahr = extract(year from r.tag)::int) then
    raise exception 'Das Jahr % ist abgeschlossen.', extract(year from r.tag)::int;
  end if;
  if tg_op = 'UPDATE' and old.tag <> new.tag and exists (select 1 from zeit_abschluss a where a.benutzer_id = old.benutzer_id and a.jahr = extract(year from old.tag)::int) then
    raise exception 'Das Jahr % ist abgeschlossen.', extract(year from old.tag)::int;
  end if;
  if not zeit_buero() then
    if (r.tag < heute - 8 or (tg_op = 'UPDATE' and old.tag < heute - 8))
       and not exists (select 1 from zeit_freigabe f where f.benutzer_id = r.benutzer_id and f.gueltig_bis >= now()
                       and r.tag between f.von and f.bis and (tg_op <> 'UPDATE' or old.tag between f.von and f.bis)) then
      raise exception 'Tage, die mehr als 8 Tage zurückliegen, sind gesperrt. Bitte beim Büro freischalten lassen.';
    end if;
  end if;
  if tg_op <> 'DELETE' then new.geaendert_am := now(); new.erfasst_von := auth.uid(); end if;
  return r;
end $$;
