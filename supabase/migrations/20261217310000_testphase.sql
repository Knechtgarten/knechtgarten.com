-- Testphase bis So 10.1.2027 (Wunsch Stefan 2026-12-17): alle ausser Büro/Admin üben mit Zeit, Fotos und Anhänger-Reservationen.
-- Probe-Fotos und -Reservationen werden markiert; in der Nacht auf den 11.1.2027 räumt testphase_abschliessen() auf, Fotos löscht die Edge Function testphase-ende.
insert into public.app_einstellung (schluessel, wert) values ('testphase',
  '{"ende":"2027-01-11","start_buero":"2027-01-04","start":{"cbb11cc5-ce58-4a49-ab69-259430e3d723":"2027-01-05"}}')
on conflict (schluessel) do update set wert = excluded.wert, aktualisiert_am = now();

create or replace function public.testphase_ende() returns timestamptz language sql stable security definer set search_path to 'public' as $$
  select ((wert::jsonb->>'ende')::date)::timestamp at time zone 'Europe/Zurich' from app_einstellung where schluessel = 'testphase' $$;
create or replace function public.testphase_ich() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(now() < testphase_ende(), false) and exists (select 1 from benutzer where id = auth.uid() and rolle not in ('admin', 'buero_team')) $$;

alter table public.pflege_foto add column if not exists probe boolean not null default false;
alter table public.planer_ressource_einsatz add column if not exists probe boolean not null default false;

create or replace function public.probe_markieren() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_table_name = 'pflege_foto' then
    if tg_op = 'INSERT' then new.probe := testphase_ich(); elsif auth.uid() is not null then new.probe := old.probe; end if;
  else
    if tg_op = 'INSERT' then
      new.probe := testphase_ich() and new.einsatz_id is null and new.art = 'zuteilung'
        and exists (select 1 from planer_ressource r where r.id = new.ressource_id and r.selbst_reservierbar);
    elsif auth.uid() is not null then new.probe := old.probe and not ist_buero_oder_admin(); end if;   -- vom Büro übernommen = echt
  end if;
  return new;
end $$;
drop trigger if exists a_probe on public.pflege_foto;
create trigger a_probe before insert or update on public.pflege_foto for each row execute function public.probe_markieren();
drop trigger if exists a_probe on public.planer_ressource_einsatz;
create trigger a_probe before insert or update on public.planer_ressource_einsatz for each row execute function public.probe_markieren();

-- Probe-Fotos sieht nur, wer sie gemacht hat
drop policy if exists pflege_foto_probe on public.pflege_foto;
create policy pflege_foto_probe on public.pflege_foto as restrictive for select using (not probe or erstellt_von = (select auth.uid()));

-- Probe-Reservationen blockieren das Büro nicht
create or replace function public.planer_reservation_frei() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare wer text;
begin
  if new.art <> 'zuteilung' or new.beginn is null or not exists (select 1 from planer_ressource r where r.id = new.ressource_id and r.selbst_reservierbar) then return new; end if;
  select pp.name into wer from planer_ressource_einsatz e left join planer_person pp on pp.id = e.person_id
   where e.ressource_id = new.ressource_id and e.id <> new.id and e.art = 'zuteilung' and e.beginn < new.ende and e.ende > new.beginn
     and not (e.probe and ist_buero_oder_admin()) limit 1;
  if found then raise exception 'Schon reserviert von %', coalesce(wer, 'jemand anderem') using errcode = 'P0001'; end if;
  return new;
end $$;

create or replace function public.testphase_abschliessen() returns text language plpgsql security definer set search_path to 'public' as $$
declare t jsonb; b record; s date; nz int := 0; nr int; n int;
begin
  if now() < coalesce(testphase_ende(), 'infinity') then return 'Testphase läuft noch'; end if;
  select wert::jsonb into t from app_einstellung where schluessel = 'testphase';
  if t ? 'erledigt' then return 'schon erledigt'; end if;
  delete from zeit_visum where monat < date '2027-01-01';
  delete from zeit_monat where monat < date '2027-01-01';
  alter table zeit_tag disable trigger zeit_tag_sperre;
  alter table zeit_tag disable trigger zeit_tag_monat_fest;
  for b in select id, rolle, zeit_start, eintritt from benutzer loop
    s := coalesce((t->'start'->>(b.id::text))::date, case when b.rolle in ('admin', 'buero_team') then (t->>'start_buero')::date else (t->>'ende')::date end);
    delete from zeit_tag where benutzer_id = b.id and tag < s; get diagnostics n = row_count; nz := nz + n;
    if coalesce(b.zeit_start, b.eintritt, date '2000-01-01') < s then update benutzer set zeit_start = s where id = b.id; end if;
  end loop;
  alter table zeit_tag enable trigger zeit_tag_sperre;
  alter table zeit_tag enable trigger zeit_tag_monat_fest;
  delete from planer_ressource_einsatz where probe; get diagnostics nr = row_count;
  update app_einstellung set wert = (t || jsonb_build_object('erledigt', now(), 'zeit', nz, 'reservationen', nr))::text, aktualisiert_am = now() where schluessel = 'testphase';
  return format('%s Zeiteinträge, %s Reservationen gelöscht', nz, nr);
end $$;
revoke execute on function public.testphase_abschliessen() from public, anon, authenticated;

-- 11.1. 00:05 Schweizer Zeit (UTC+1), eine Wiederholung; Fotos danach stündlich bis morgens (nur markierte, mehrfach harmlos)
select cron.schedule('testphase-ende', '5 23 10 1 *', 'select public.testphase_abschliessen()');
select cron.schedule('testphase-ende-2', '5 2 11 1 *', 'select public.testphase_abschliessen()');
select cron.schedule('testphase-fotos', '15 0-5 11 1 *', $c$select net.http_post(url := 'https://oalapdxinqlnzwxhyuzy.supabase.co/functions/v1/testphase-ende', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 120000)$c$);
