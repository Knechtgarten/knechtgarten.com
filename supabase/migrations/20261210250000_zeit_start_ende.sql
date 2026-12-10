-- 2026-12-10 Zeitkonto-Start/-Ende: Standard «wie Eintritt» / «wie Austritt», im Sonderfall eigenes Datum.
-- Eintritt/Austritt sind Firmendaten und bleiben in der Kachel änderbar; gesperrt wird nur, was die Rechnung verändert.
alter table public.benutzer add column if not exists zeit_start date, add column if not exists zeit_ende date;
comment on column public.benutzer.zeit_start is 'Start Zeitkonto; null = wie Eintritt (frühestens 1.12.2026). Wird beim ersten Visum festgeschrieben.';
comment on column public.benutzer.zeit_ende is 'Ende Zeitkonto; null = wie Austritt. Wird beim Austrittsabschluss festgeschrieben.';

-- wirksamer Start (wie im Tool: Eintritt bzw. eigenes Datum, frühestens Start der Zeiterfassung)
create or replace function zeit_start_eff(p_start date, p_ein date) returns date language sql immutable as $$
  select greatest(coalesce(p_start, p_ein, date '2026-12-01'), date '2026-12-01');
$$;

create or replace function benutzer_ein_austritt_fest() returns trigger language plpgsql security definer set search_path = public as $$
declare so date := zeit_start_eff(old.zeit_start, old.eintritt); sn date := zeit_start_eff(new.zeit_start, new.eintritt);
        eo date := coalesce(old.zeit_ende, old.austritt); en date := coalesce(new.zeit_ende, new.austritt); d date;
        vis boolean := exists (select 1 from zeit_visum v where v.benutzer_id = old.id);
begin
  if new.geburtsdatum is distinct from old.geburtsdatum and vis then
    raise exception 'Das Geburtsdatum ist fest, seit der erste Monat visiert ist (davon hängen die Ferien ab).'; end if;
  if so is distinct from sn then
    if vis then raise exception 'Der Start des Zeitkontos ist fest, seit der erste Monat visiert ist.'; end if;
    update zeit_korrektur set datum = sn where benutzer_id = old.id and art = 'start';   -- Startsaldo wandert mit
  end if;
  if eo is distinct from en then
    if exists (select 1 from zeit_austritt a where a.benutzer_id = old.id) then
      raise exception 'Das Ende des Zeitkontos ist fest, seit der Austrittsabschluss gemacht ist.'; end if;
    d := least(coalesce(eo, en), coalesce(en, eo));
    if exists (select 1 from zeit_visum v where v.benutzer_id = old.id and (v.monat + interval '1 month' - interval '1 day')::date > d) then
      raise exception 'Das Ende des Zeitkontos würde einen schon visierten Monat verändern. Bitte ein Datum nach dem letzten visierten Monat wählen.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists benutzer_ein_austritt_fest on public.benutzer;
create trigger benutzer_ein_austritt_fest before update of eintritt, austritt, geburtsdatum, zeit_start, zeit_ende on public.benutzer
  for each row execute function benutzer_ein_austritt_fest();

-- Erstes Visum: Start festschreiben (danach darf der Eintritt in der Kachel frei korrigiert werden)
create or replace function zeit_visum_start_fix() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update benutzer set zeit_start = zeit_start_eff(zeit_start, eintritt) where id = new.benutzer_id and zeit_start is null;
  return new;
end $$;
drop trigger if exists zeit_visum_start_fix on public.zeit_visum;
create trigger zeit_visum_start_fix before insert on public.zeit_visum for each row execute function zeit_visum_start_fix();

-- Austrittsabschluss: Ende festschreiben; beim Aufheben wieder «wie Austritt», falls gleich
create or replace function zeit_austritt_ende_fix() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update benutzer set zeit_ende = new.datum where id = new.benutzer_id and zeit_ende is null;
    return new;
  end if;
  update benutzer set zeit_ende = null where id = old.benutzer_id and zeit_ende = austritt;
  return old;
end $$;
drop trigger if exists zeit_austritt_ende_fix on public.zeit_austritt;
create trigger zeit_austritt_ende_fix after insert or delete on public.zeit_austritt for each row execute function zeit_austritt_ende_fix();

-- Austrittsmonat visieren: Ende des Zeitkontos statt Austritt
create or replace function zeit_austritt_monat_ok(p_id uuid, p_monat date) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from benutzer b where b.id = p_id and coalesce(b.zeit_ende, b.austritt) is not null
    and date_trunc('month', coalesce(b.zeit_ende, b.austritt))::date = date_trunc('month', p_monat)::date
    and coalesce(b.zeit_ende, b.austritt) < (now() at time zone 'Europe/Zurich')::date);
$$;
