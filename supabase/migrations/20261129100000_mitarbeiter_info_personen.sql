-- Infos an Mitarbeitende: zusätzlich an einzelne Personen (2026-11-29)
-- Empfänger = (keine Gruppen und keine Personen) ODER eigene Gruppe in gruppen ODER eigene ID in personen
alter table mitarbeiter_info add column if not exists personen uuid[];

drop policy if exists mitarbeiter_info_lesen on mitarbeiter_info;
create policy mitarbeiter_info_lesen on mitarbeiter_info for select using (
  ist_eingeloggter_benutzer() and (
    (coalesce(cardinality(gruppen), 0) = 0 and coalesce(cardinality(personen), 0) = 0)
    or (select benutzer.recht_gruppe_id from benutzer where benutzer.id = auth.uid()) = any (gruppen)
    or auth.uid() = any (personen)
    or recht_darf('verw', 'infos', 'anzeigen')));

create or replace function public.mitarbeiter_info_lesestand(p_info uuid)
 returns table(benutzer_id uuid, name text, gelesen_am timestamp with time zone)
 language sql stable security definer set search_path to 'public'
as $function$
  select b.id, coalesce(nullif(b.anzeigename, ''), b.email), g.gelesen_am
  from mitarbeiter_info i
  join benutzer b on b.aktiv and b.rolle is not null and not coalesce(b.ist_platzhalter, false)
    and ((coalesce(cardinality(i.gruppen), 0) = 0 and coalesce(cardinality(i.personen), 0) = 0)
      or b.recht_gruppe_id = any(i.gruppen) or b.id = any(i.personen))
  left join mitarbeiter_info_gelesen g on g.info_id = i.id and g.benutzer_id = b.id
  where i.id = p_info and recht_darf('verw', 'infos', 'anzeigen')
  order by g.gelesen_am is null, 2;
$function$;

-- Absender-Name für die Anzeige (Info an einzelne Gruppen/Personen zeigt den Verfasser)
create or replace function public.mitarbeiter_info_absender(p_ids uuid[])
 returns table(id uuid, name text) language sql stable security definer set search_path to 'public'
as $function$ select b.id, coalesce(nullif(b.anzeigename, ''), b.email) from benutzer b where b.id = any(p_ids) and ist_eingeloggter_benutzer(); $function$;
grant execute on function public.mitarbeiter_info_absender(uuid[]) to authenticated;
