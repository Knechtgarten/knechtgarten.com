-- 2026-12-10 Prüfung Zeiterfassung: Absenzen und Krank/Unfall-50-%-Rahmen bestimmen bezahlte Zeit und Ferien.
-- 1) Eigene Absenzen/Rahmen darf nur das Büro eintragen, ändern oder löschen (sonst könnte sich jemand selbst Krank eintragen oder Ferien löschen).
-- 2) In einem abgeschlossenen Jahr (zeit_abschluss) ändert niemand mehr Absenzen oder Rahmen.
-- 3) Rahmen Krank/Unfall 50 % nur für Personen, die man im Planer bearbeiten darf.
create or replace function zeit_absenz_schutz() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; relevant boolean; b uuid; buero boolean := zeit_buero() or ist_buero_oder_admin();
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
  return r;
end $$;
drop trigger if exists zeit_absenz_schutz on public.planer_einsatz;
create trigger zeit_absenz_schutz before insert or update or delete on public.planer_einsatz for each row execute function zeit_absenz_schutz();
drop trigger if exists zeit_absenz_schutz on public.planer_sperre;
create trigger zeit_absenz_schutz before insert or update or delete on public.planer_sperre for each row execute function zeit_absenz_schutz();
