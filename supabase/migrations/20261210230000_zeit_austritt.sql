-- 2026-12-10 Austrittsabschluss + Sperren
-- Austrittsabschluss: Saldo Überzeit und Ferien am Austrittstag werden auf 0 gebracht (auszahlen, verfällt, Lohnabzug, erlassen).
create table if not exists public.zeit_austritt (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null unique references public.benutzer(id) on delete cascade,
  datum date not null,
  saldo_min int not null,
  ferien numeric(6,2) not null,
  ueber_art text check (ueber_art in ('auszahlen', 'verfaellt', 'lohnabzug', 'erlassen')),
  ferien_art text check (ferien_art in ('auszahlen', 'verfaellt', 'lohnabzug', 'erlassen')),
  korr_ids uuid[] not null default '{}',
  buero_am timestamptz not null default now(),
  buero_von uuid default auth.uid(),
  ma_am timestamptz,
  ma_name text
);
alter table public.zeit_austritt enable row level security;
drop policy if exists zeit_austritt_lesen on public.zeit_austritt;
create policy zeit_austritt_lesen on public.zeit_austritt for select to authenticated using (benutzer_id = auth.uid() or zeit_buero());
drop policy if exists zeit_austritt_buero on public.zeit_austritt;
create policy zeit_austritt_buero on public.zeit_austritt for all to authenticated using (zeit_buero()) with check (zeit_buero());

-- Mitarbeiter/in bestätigt den Austrittsabschluss «Stimmt so»
create or replace function zeit_austritt_bestaetigen() returns void language plpgsql security definer set search_path = public as $$
begin
  update zeit_austritt set ma_am = now(), ma_name = (select coalesce(nullif(name_dokumente, ''), nullif(anzeigename, ''), email) from benutzer where id = auth.uid())
  where benutzer_id = auth.uid() and ma_am is null;
  if not found then raise exception 'Kein offener Austrittsabschluss.'; end if;
end $$;
grant execute on function zeit_austritt_bestaetigen() to authenticated;

-- Eintritt fest ab dem ersten Visum, Austritt fest ab dem Austrittsabschluss
create or replace function benutzer_ein_austritt_fest() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.eintritt is distinct from old.eintritt and exists (select 1 from zeit_visum v where v.benutzer_id = old.id) then
    raise exception 'Der Eintritt ist fest, seit der erste Monat visiert ist.'; end if;
  if new.austritt is distinct from old.austritt and exists (select 1 from zeit_austritt a where a.benutzer_id = old.id) then
    raise exception 'Der Austritt ist fest, seit der Austrittsabschluss gemacht ist.'; end if;
  return new;
end $$;
drop trigger if exists benutzer_ein_austritt_fest on public.benutzer;
create trigger benutzer_ein_austritt_fest before update of eintritt, austritt on public.benutzer for each row execute function benutzer_ein_austritt_fest();

-- Startsaldo fest ab dem ersten Visum
create or replace function zeit_start_fest() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  if (r.art = 'start' or (tg_op = 'UPDATE' and old.art = 'start')) and exists (select 1 from zeit_visum v where v.benutzer_id = r.benutzer_id) then
    raise exception 'Der Startsaldo ist fest, seit der erste Monat visiert ist. Bitte eine allgemeine Korrektur erfassen.'; end if;
  return r;
end $$;
drop trigger if exists zeit_start_fest on public.zeit_korrektur;
create trigger zeit_start_fest before insert or update or delete on public.zeit_korrektur for each row execute function zeit_start_fest();

-- Monat des Austritts: darf ab dem Tag nach dem Austritt zum Visieren gegeben und visiert werden (auch wenn der Monat noch läuft)
create or replace function zeit_austritt_monat_ok(p_id uuid, p_monat date) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from benutzer b where b.id = p_id and b.austritt is not null
    and date_trunc('month', b.austritt)::date = p_monat and b.austritt < (now() at time zone 'Europe/Zurich')::date);
$$;

create or replace function zeit_freigeben(p_ids uuid[], p_monat date) returns int
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_monat)::date; n int;
begin
  if not zeit_buero() then raise exception 'Keine Berechtigung.'; end if;
  if m >= date_trunc('month', (now() at time zone 'Europe/Zurich'))::date
     and exists (select 1 from unnest(p_ids) x where not zeit_austritt_monat_ok(x, m)) then raise exception 'Der Monat ist noch nicht vorbei.'; end if;
  insert into zeit_monat (benutzer_id, monat, frei_am, frei_von)
    select x, m, now(), auth.uid() from unnest(p_ids) x
  on conflict (benutzer_id, monat) do update set frei_am = now(), frei_von = auth.uid(), spaeter_bis = null, einwand = null, einwand_am = null;
  get diagnostics n = row_count; return n;
end $$;

create or replace function zeit_visieren(p_monat date, p_geraet text, p_saldo int, p_ferien numeric, p_ist int, p_bezogen numeric default null) returns void
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_monat)::date;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet.'; end if;
  if m >= date_trunc('month', (now() at time zone 'Europe/Zurich'))::date and not zeit_austritt_monat_ok(auth.uid(), m) then raise exception 'Der Monat ist noch nicht vorbei.'; end if;
  if not exists (select 1 from zeit_monat where benutzer_id = auth.uid() and monat = m and frei_am is not null and einwand is null) then
    raise exception 'Der Monat ist vom Büro noch nicht freigegeben.'; end if;
  insert into zeit_visum (benutzer_id, monat, geraet, saldo_min, ferien, ist_min, ferien_bezogen) values (auth.uid(), m, left(p_geraet, 400), p_saldo, p_ferien, p_ist, p_bezogen);
  update zeit_monat set spaeter_bis = null where benutzer_id = auth.uid() and monat = m;
end $$;
