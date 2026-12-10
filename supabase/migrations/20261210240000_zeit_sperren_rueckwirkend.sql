-- 2026-12-10 Prüfung: nichts darf rückwirkend einen visierten Monat oder ein abgeschlossenes Jahr verändern.

-- Hilfe: Ist der Monat von d (oder ein späterer) für diese Person visiert bzw. das Jahr abgeschlossen?
create or replace function zeit_fest_ab(p_b uuid, p_d date) returns boolean language sql stable security definer set search_path = public as $$
  select p_b is not null and p_d is not null and (
    exists (select 1 from zeit_visum v where v.benutzer_id = p_b and v.monat >= date_trunc('month', p_d)::date)
    or exists (select 1 from zeit_abschluss a where a.benutzer_id = p_b and a.jahr >= extract(year from p_d)::int));
$$;

-- 1) Pensum-Zeilen: nicht ändern/löschen/neu, wenn «ab» in einem visierten Monat liegt (die Zeile gilt ab dort)
create or replace function zeit_anstellung_fest() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op <> 'INSERT' and zeit_fest_ab(old.benutzer_id, old.ab) then
    raise exception 'Diese Pensum-Zeile gilt in einem visierten Monat und ist fest. Bitte «+ Pensum ändern ab …» mit einem späteren Datum.'; end if;
  if tg_op <> 'DELETE' and zeit_fest_ab(new.benutzer_id, new.ab) then
    raise exception 'Ab diesem Datum ist schon ein Monat visiert. Bitte ein späteres Datum wählen.'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists zeit_anstellung_fest on public.zeit_anstellung;
create trigger zeit_anstellung_fest before insert or update or delete on public.zeit_anstellung for each row execute function zeit_anstellung_fest();

-- 2) Feiertage: fest in Monaten, die schon jemand visiert hat (oder Jahr abgeschlossen)
create or replace function planer_feiertag_fest() returns trigger language plpgsql security definer set search_path = public as $$
declare d date;
begin
  foreach d in array array[case when tg_op <> 'INSERT' then old.datum end, case when tg_op <> 'DELETE' then new.datum end] loop
    if d is not null and (exists (select 1 from zeit_visum v where v.monat = date_trunc('month', d)::date)
                          or exists (select 1 from zeit_abschluss a where a.jahr = extract(year from d)::int)) then
      raise exception 'Der Feiertag liegt in einem Monat, der schon visiert ist – er ist fest.'; end if;
  end loop;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists planer_feiertag_fest on public.planer_feiertag;
create trigger planer_feiertag_fest before insert or update or delete on public.planer_feiertag for each row execute function planer_feiertag_fest();

-- 3) Absenz-Arten: Name und Wirkung auf die Zeit fest, sobald es ein Visum gibt (sonst ändern sich alle alten Absenzen)
create or replace function planer_absenz_typ_fest() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from zeit_visum) then return case when tg_op = 'DELETE' then old else new end; end if;
  if tg_op = 'DELETE' or new.name is distinct from old.name or new.zeit_wirkung is distinct from old.zeit_wirkung then
    raise exception 'Name und Wirkung dieser Absenz-Art sind fest, seit Monate visiert sind. Für eine andere Wirkung eine neue Absenz-Art anlegen.'; end if;
  return new;
end $$;
drop trigger if exists planer_absenz_typ_fest on public.planer_absenz_typ;
create trigger planer_absenz_typ_fest before update or delete on public.planer_absenz_typ for each row execute function planer_absenz_typ_fest();

-- 4) Einstellungen › Zeit: Sollzeit, Ferien, Karenz fest ab dem ersten Visum (Grenzen für den Jahresabschluss bleiben änderbar)
create or replace function app_einstellung_zeit_fest() returns trigger language plpgsql security definer set search_path = public as $$
declare k text; o jsonb; n jsonb;
begin
  if coalesce(new.schluessel, old.schluessel) <> 'zeit' or not exists (select 1 from zeit_visum) then return case when tg_op = 'DELETE' then old else new end; end if;
  if tg_op = 'DELETE' then raise exception 'Die Zeit-Einstellungen sind fest, seit Monate visiert sind.'; end if;
  o := coalesce(nullif(old.wert, ''), '{}')::jsonb; n := coalesce(nullif(new.wert, ''), '{}')::jsonb;
  foreach k in array array['wochenstunden', 'arbeitstage', 'ferien_wochen', 'ferien_wochen_alt', 'ferien_alter', 'karenz_tage'] loop
    if (o ->> k) is distinct from (n ->> k) and (o ->> k)::numeric is distinct from (n ->> k)::numeric then
      raise exception 'Sollzeit, Ferien und Karenztage sind fest, seit Monate visiert sind (sonst ändern sich alle alten Monate). Abweichungen pro Person über «Pensum ändern ab …».'; end if;
  end loop;
  return new;
end $$;
drop trigger if exists app_einstellung_zeit_fest on public.app_einstellung;
create trigger app_einstellung_zeit_fest before update or delete on public.app_einstellung for each row execute function app_einstellung_zeit_fest();

-- 5) + 7) Eintritt/Geburtsdatum fest ab dem ersten Visum; Austritt fest ab dem Austrittsabschluss und nie in/vor einem visierten Monat
create or replace function benutzer_ein_austritt_fest() returns trigger language plpgsql security definer set search_path = public as $$
declare d date;
begin
  if new.eintritt is distinct from old.eintritt and exists (select 1 from zeit_visum v where v.benutzer_id = old.id) then
    raise exception 'Der Eintritt ist fest, seit der erste Monat visiert ist.'; end if;
  if new.geburtsdatum is distinct from old.geburtsdatum and exists (select 1 from zeit_visum v where v.benutzer_id = old.id) then
    raise exception 'Das Geburtsdatum ist fest, seit der erste Monat visiert ist (davon hängen die Ferien ab).'; end if;
  if new.austritt is distinct from old.austritt then
    if exists (select 1 from zeit_austritt a where a.benutzer_id = old.id) then
      raise exception 'Der Austritt ist fest, seit der Austrittsabschluss gemacht ist.'; end if;
    -- betroffen sind alle Tage nach dem früheren der beiden Daten (alt/neu); kein visierter Monat darf danach enden
    d := least(coalesce(old.austritt, new.austritt), coalesce(new.austritt, old.austritt));
    if exists (select 1 from zeit_visum v where v.benutzer_id = old.id and (v.monat + interval '1 month' - interval '1 day')::date > d) then
      raise exception 'Der Austritt würde einen schon visierten Monat verändern. Bitte ein Datum nach dem letzten visierten Monat wählen.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists benutzer_ein_austritt_fest on public.benutzer;
create trigger benutzer_ein_austritt_fest before update of eintritt, austritt, geburtsdatum on public.benutzer for each row execute function benutzer_ein_austritt_fest();

-- 6) Absenzen und Krank/Unfall-Rahmen: fest im visierten Monat (zusätzlich zum abgeschlossenen Jahr)
create or replace function zeit_absenz_schutz() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; relevant boolean; b uuid; bo uuid; buero boolean := zeit_buero() or ist_buero_oder_admin();
begin
  r := case when tg_op = 'DELETE' then old else new end;
  if tg_table_name = 'planer_einsatz' then
    relevant := (tg_op <> 'INSERT' and old.art = 'absenz') or (tg_op <> 'DELETE' and new.art = 'absenz');
  else
    relevant := (tg_op <> 'INSERT' and old.art in ('unfall50', 'krank50')) or (tg_op <> 'DELETE' and new.art in ('unfall50', 'krank50'));
    if relevant and tg_op <> 'DELETE' and new.art in ('unfall50', 'krank50') and not planer_darf_person(new.person_id) then
      raise exception 'Keine Berechtigung für diese Person.';
    end if;
  end if;
  if not relevant then return r; end if;
  select pp.benutzer_id into b from planer_person pp where pp.id = r.person_id;
  if not buero and b is not null and b = auth.uid() then
    raise exception 'Eigene Absenzen trägt das Büro ein.';
  end if;
  if tg_op = 'UPDATE' and old.person_id <> new.person_id and not buero
     and exists (select 1 from planer_person pp where pp.id = old.person_id and pp.benutzer_id = auth.uid()) then
    raise exception 'Eigene Absenzen trägt das Büro ein.';
  end if;
  if b is not null and exists (select 1 from zeit_abschluss a where a.benutzer_id = b
       and a.jahr between extract(year from (r.beginn at time zone 'Europe/Zurich'))::int and extract(year from (r.ende at time zone 'Europe/Zurich'))::int) then
    raise exception 'Das Jahr ist für diese Person abgeschlossen.';
  end if;
  if tg_op = 'UPDATE' and exists (select 1 from planer_person pp join zeit_abschluss a on a.benutzer_id = pp.benutzer_id where pp.id = old.person_id
       and a.jahr between extract(year from (old.beginn at time zone 'Europe/Zurich'))::int and extract(year from (old.ende at time zone 'Europe/Zurich'))::int) then
    raise exception 'Das Jahr ist für diese Person abgeschlossen.';
  end if;
  -- visierter Monat. Nur verschoben/verlängert/gekürzt (gleiche Person, Art, Titel): erlaubt, solange der Teil in visierten Monaten gleich bleibt
  if tg_op = 'UPDATE' and old.person_id = new.person_id and old.art = new.art and (to_jsonb(old) ->> 'titel') is not distinct from (to_jsonb(new) ->> 'titel') then
    if b is not null and exists (select 1 from zeit_visum v
         cross join lateral (select (v.monat::timestamp at time zone 'Europe/Zurich') m0, ((v.monat + interval '1 month')::timestamp at time zone 'Europe/Zurich') m1) x
         where v.benutzer_id = b
           and (case when old.beginn < x.m1 and old.ende > x.m0 then array[greatest(old.beginn, x.m0), least(old.ende, x.m1)] end)
               is distinct from (case when new.beginn < x.m1 and new.ende > x.m0 then array[greatest(new.beginn, x.m0), least(new.ende, x.m1)] end)) then
      raise exception 'In einem schon visierten Monat ist die Absenz fest. Bitte nur ausserhalb davon ändern oder eine Korrektur im Zeitkonto erfassen.';
    end if;
    return r;
  end if;
  -- sonst: neue Lage (insert/update) und alte Lage (update/delete) prüfen; Ende ist exklusiv
  if tg_op <> 'DELETE' and b is not null and exists (select 1 from zeit_visum v where v.benutzer_id = b
       and v.monat between date_trunc('month', new.beginn at time zone 'Europe/Zurich')::date and date_trunc('month', (new.ende - interval '1 second') at time zone 'Europe/Zurich')::date) then
    raise exception 'In diesem Zeitraum ist ein Monat schon visiert – die Absenz ist dort fest. Bitte eine Korrektur im Zeitkonto erfassen.';
  end if;
  if tg_op <> 'INSERT' then
    select pp.benutzer_id into bo from planer_person pp where pp.id = old.person_id;
    if bo is not null and exists (select 1 from zeit_visum v where v.benutzer_id = bo
         and v.monat between date_trunc('month', old.beginn at time zone 'Europe/Zurich')::date and date_trunc('month', (old.ende - interval '1 second') at time zone 'Europe/Zurich')::date) then
      raise exception 'Diese Absenz liegt in einem schon visierten Monat und ist fest. Bitte eine Korrektur im Zeitkonto erfassen.';
    end if;
  end if;
  return r;
end $$;
