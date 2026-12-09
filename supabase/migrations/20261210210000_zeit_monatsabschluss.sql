-- 2026-12-10 Monatsabschluss: Büro gibt frei → Mitarbeiter bestätigt (oder «Später» / «Stimmt nicht»). Danach ist der Monat fest.
create table if not exists public.zeit_monat (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references public.benutzer(id) on delete cascade,
  monat date not null,
  frei_am timestamptz, frei_von uuid,
  spaeter_bis timestamptz,
  einwand text, einwand_am timestamptz,
  unique (benutzer_id, monat));
alter table public.zeit_monat enable row level security;
drop policy if exists zeit_monat_lesen on public.zeit_monat;
create policy zeit_monat_lesen on public.zeit_monat for select to authenticated using (benutzer_id = auth.uid() or zeit_buero());
drop policy if exists zeit_monat_buero on public.zeit_monat;
create policy zeit_monat_buero on public.zeit_monat for all to authenticated using (zeit_buero()) with check (zeit_buero());

alter table public.zeit_korrektur add column if not exists auszahlung boolean not null default false;

-- Büro: Monat für Personen freigeben (setzt «Später» und «Stimmt nicht» zurück)
create or replace function zeit_freigeben(p_ids uuid[], p_monat date) returns int
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_monat)::date; n int;
begin
  if not zeit_buero() then raise exception 'Keine Berechtigung.'; end if;
  if m >= date_trunc('month', (now() at time zone 'Europe/Zurich'))::date then raise exception 'Der Monat ist noch nicht vorbei.'; end if;
  insert into zeit_monat (benutzer_id, monat, frei_am, frei_von)
    select x, m, now(), auth.uid() from unnest(p_ids) x
  on conflict (benutzer_id, monat) do update set frei_am = now(), frei_von = auth.uid(), spaeter_bis = null, einwand = null, einwand_am = null;
  get diagnostics n = row_count; return n;
end $$;
grant execute on function zeit_freigeben(uuid[], date) to authenticated;

-- Mitarbeiter: «Später» (12 Std.) und «Stimmt nicht» (Notiz ans Büro)
create or replace function zeit_spaeter(p_monat date) returns void
language plpgsql security definer set search_path = public as $$
begin
  update zeit_monat set spaeter_bis = now() + interval '12 hours' where benutzer_id = auth.uid() and monat = date_trunc('month', p_monat)::date;
end $$;
grant execute on function zeit_spaeter(date) to authenticated;
create or replace function zeit_einwand(p_monat date, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_text), '') = '' then raise exception 'Bitte kurz schreiben, was nicht stimmt.'; end if;
  update zeit_monat set einwand = left(trim(p_text), 1000), einwand_am = now() where benutzer_id = auth.uid() and monat = date_trunc('month', p_monat)::date;
end $$;
grant execute on function zeit_einwand(date, text) to authenticated;

-- Bestätigen nur nach Freigabe und ohne offenen Einwand
create or replace function zeit_visieren(p_monat date, p_geraet text, p_saldo int, p_ferien numeric, p_ist int, p_bezogen numeric default null) returns void
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', p_monat)::date;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet.'; end if;
  if m >= date_trunc('month', (now() at time zone 'Europe/Zurich'))::date then raise exception 'Der Monat ist noch nicht vorbei.'; end if;
  if not exists (select 1 from zeit_monat where benutzer_id = auth.uid() and monat = m and frei_am is not null and einwand is null) then
    raise exception 'Der Monat ist vom Büro noch nicht freigegeben.'; end if;
  insert into zeit_visum (benutzer_id, monat, geraet, saldo_min, ferien, ist_min, ferien_bezogen) values (auth.uid(), m, left(p_geraet, 400), p_saldo, p_ferien, p_ist, p_bezogen);
  update zeit_monat set spaeter_bis = null where benutzer_id = auth.uid() and monat = m;
end $$;

-- Bestätigter Monat ist fest: Tage nicht mehr ändern (auch Büro), Korrekturen nur mit Datum in einem offenen Monat
create or replace function zeit_monat_fest() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; d date;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  if tg_table_name = 'zeit_tag' then d := r.tag;
  else if r.art <> 'korrektur' then return case when tg_op = 'DELETE' then old else new end; end if; d := r.datum; end if;
  if exists (select 1 from zeit_visum v where v.benutzer_id = r.benutzer_id and v.monat = date_trunc('month', d)::date) then
    raise exception '% ist bestätigt und fest. Bitte eine Korrektur mit heutigem Datum erfassen.', to_char(d, 'MM.YYYY'); end if;
  if tg_op = 'UPDATE' then
    if tg_table_name = 'zeit_tag' then d := old.tag; else d := old.datum; end if;
    if exists (select 1 from zeit_visum v where v.benutzer_id = old.benutzer_id and v.monat = date_trunc('month', d)::date) then
      raise exception '% ist bestätigt und fest.', to_char(d, 'MM.YYYY'); end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists zeit_tag_monat_fest on public.zeit_tag;
create trigger zeit_tag_monat_fest before insert or update or delete on public.zeit_tag for each row execute function zeit_monat_fest();
drop trigger if exists zeit_korrektur_monat_fest on public.zeit_korrektur;
create trigger zeit_korrektur_monat_fest before insert or update or delete on public.zeit_korrektur for each row execute function zeit_monat_fest();
