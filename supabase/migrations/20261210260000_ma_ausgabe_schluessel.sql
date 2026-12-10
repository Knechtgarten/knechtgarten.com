-- 2026-12-10 Mitarbeitende: Kleider-/Material-Ausgabe (Verlauf) und Schlüssel (mit Bestätigung auf dem Handy).
create table if not exists public.ma_ausgabe (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references public.benutzer(id) on delete cascade,
  datum date not null default ((now() at time zone 'Europe/Zurich')::date),
  mengen jsonb not null default '{}'::jsonb,          -- {"tshirt": 2, "hose": 1, …}
  notiz text,
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid()
);
create index if not exists ma_ausgabe_benutzer on public.ma_ausgabe(benutzer_id, datum);
alter table public.ma_ausgabe enable row level security;
drop policy if exists ma_ausgabe_lesen on public.ma_ausgabe;
create policy ma_ausgabe_lesen on public.ma_ausgabe for select to authenticated using (benutzer_id = auth.uid() or ist_buero_oder_admin());
drop policy if exists ma_ausgabe_buero on public.ma_ausgabe;
create policy ma_ausgabe_buero on public.ma_ausgabe for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());

create table if not exists public.ma_schluessel (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references public.benutzer(id) on delete cascade,
  bezeichnung text not null default '',
  erhalten date default ((now() at time zone 'Europe/Zurich')::date),
  zurueck date,
  ma_am timestamptz,                                   -- bestätigt von der Person (Handy «Stimmt so»)
  ma_name text,
  erstellt_am timestamptz not null default now(),
  erstellt_von uuid default auth.uid()
);
create index if not exists ma_schluessel_benutzer on public.ma_schluessel(benutzer_id);
alter table public.ma_schluessel enable row level security;
drop policy if exists ma_schluessel_lesen on public.ma_schluessel;
create policy ma_schluessel_lesen on public.ma_schluessel for select to authenticated using (benutzer_id = auth.uid() or ist_buero_oder_admin());
drop policy if exists ma_schluessel_buero on public.ma_schluessel;
create policy ma_schluessel_buero on public.ma_schluessel for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());

-- Bezeichnung oder Datum geändert → Bestätigung neu nötig
create or replace function ma_schluessel_neu_bestaetigen() returns trigger language plpgsql as $$
begin
  if new.bezeichnung is distinct from old.bezeichnung or new.erhalten is distinct from old.erhalten then new.ma_am := null; new.ma_name := null; end if;
  return new;
end $$;
drop trigger if exists ma_schluessel_neu_bestaetigen on public.ma_schluessel;
create trigger ma_schluessel_neu_bestaetigen before update of bezeichnung, erhalten on public.ma_schluessel for each row execute function ma_schluessel_neu_bestaetigen();

-- Die Person bestätigt den Erhalt (nur eigene Schlüssel)
create or replace function ma_schluessel_bestaetigen(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update ma_schluessel set ma_am = now(), ma_name = (select coalesce(nullif(name_dokumente, ''), nullif(anzeigename, ''), email) from benutzer where id = auth.uid())
   where id = p_id and benutzer_id = auth.uid() and ma_am is null;
end $$;
grant execute on function ma_schluessel_bestaetigen(uuid) to authenticated;
