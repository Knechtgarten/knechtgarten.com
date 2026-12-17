-- Übersicht «Testphase» (Wunsch Stefan 2026-12-17): wer hat das Tool wann geöffnet, wie lange und was gemacht.
-- Nur während der Testphase und nur für Mitarbeitende ausserhalb des Büros (testphase_ich). Nach dem 11.1.2027 samt Kachel und Daten löschen.
create table if not exists public.testphase_besuch (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null references public.benutzer(id) on delete cascade,
  beginn timestamptz not null default now(), zuletzt timestamptz not null default now(),
  sekunden int not null default 0, tools text[] not null default '{}', handy boolean not null default true);
create index if not exists testphase_besuch_person on public.testphase_besuch (benutzer_id, zuletzt desc);
alter table public.testphase_besuch enable row level security;   -- keine Regeln: Zugriff nur über die zwei Funktionen

-- Lebenszeichen der offenen Seite (alle 20 s). Mehr als 10 Minuten Pause = neuer Besuch, gezählt wird nur durchgehende Zeit.
create or replace function public.testphase_puls(p_tool text, p_handy boolean) returns void language plpgsql security definer set search_path to 'public' as $$
declare b testphase_besuch; t text := left(coalesce(p_tool, ''), 40); pause numeric;
begin
  if auth.uid() is null or not testphase_ich() then return; end if;
  perform pg_advisory_xact_lock(hashtext('testphase_puls' || auth.uid()::text));
  select * into b from testphase_besuch where benutzer_id = auth.uid() order by zuletzt desc limit 1;
  pause := extract(epoch from now() - b.zuletzt);
  if b.id is null or pause > 600 then
    insert into testphase_besuch (benutzer_id, tools, handy) values (auth.uid(), case when t = '' then '{}' else array[t] end, coalesce(p_handy, true));
  else
    update testphase_besuch set zuletzt = now(), sekunden = sekunden + case when pause <= 45 then round(pause)::int else 0 end,
      tools = case when t = '' or t = any(tools) then tools else tools || t end where id = b.id;
  end if;
end $$;

create or replace function public.testphase_uebersicht() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from benutzer where id = auth.uid() and rolle = 'admin' and aktiv) then raise exception 'Nur für Administratoren'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'name', p.anzeigename, 'telefon', p.telefon, 'sprache', p.film_sprache,
    'login', u.last_sign_in_at,
    'link_bis', (select max(e.gueltig_bis) from benutzer_einrichtung e where e.benutzer_id = p.id),
    'zeit_tage', (select count(*) from zeit_tag z where z.benutzer_id = p.id and z.erfasst_von = p.id),
    'fotos', (select count(*) from pflege_foto f where f.erstellt_von = p.id and f.probe),
    'anhaenger', (select count(*) from planer_ressource_einsatz r join planer_person pp on pp.id = r.person_id where pp.benutzer_id = p.id and r.probe),
    'besuche', (select coalesce(jsonb_agg(jsonb_build_object('beginn', v.beginn, 'sekunden', v.sekunden, 'tools', v.tools, 'handy', v.handy,
        'zeit', (select coalesce(jsonb_agg(z.tag order by z.tag), '[]') from zeit_tag z where z.benutzer_id = p.id and z.erfasst_von = p.id and z.geaendert_am between v.beginn - interval '1 minute' and v.bis),
        'fotos', (select count(*) from pflege_foto f where f.erstellt_von = p.id and f.probe and f.aufgenommen_am between v.beginn - interval '1 minute' and v.bis),
        'anhaenger', (select count(*) from planer_ressource_einsatz r join planer_person pp on pp.id = r.person_id where pp.benutzer_id = p.id and r.probe and r.erstellt_am between v.beginn - interval '1 minute' and v.bis)
      ) order by v.beginn desc), '[]')
      from (select beginn, zuletzt + interval '1 minute' as bis, sekunden, tools, handy from testphase_besuch where benutzer_id = p.id
            union all   -- Logins vom 17.12., bevor die Aufzeichnung lief
            select s.created_at, s.created_at + interval '30 minutes', null, '{}', null from auth.sessions s
             where s.user_id = p.id and s.created_at >= '2026-12-17 00:00+01' and s.created_at < '2026-12-18 00:00+01'
               and s.created_at < coalesce((select min(beginn) from testphase_besuch where benutzer_id = p.id) - interval '1 minute', 'infinity')) v)
    ) order by p.anzeigename), '[]')
  from benutzer p left join auth.users u on u.id = p.id
  where p.aktiv and p.rolle not in ('admin', 'buero_team') and p.anzeigename <> 'Test Mitarbeiter'
    and coalesce(p.eintritt, '2000-01-01') < '2027-01-11');
end $$;
revoke all on function public.testphase_puls(text, boolean), public.testphase_uebersicht() from public, anon;
grant execute on function public.testphase_puls(text, boolean), public.testphase_uebersicht() to authenticated;
