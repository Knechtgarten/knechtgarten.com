-- «x von y gelesen» für viele Infos auf einmal (Liste/Tabelle), statt eine Abfrage pro Info (2026-11-29)
create or replace function public.mitarbeiter_info_lesezahlen(p_ids uuid[])
 returns table(info_id uuid, gelesen int, total int, ohne_login int)
 language sql stable security definer set search_path to 'public'
as $function$
  select i.id,
    count(*) filter (where g.gelesen_am is not null and not coalesce(b.ist_platzhalter, false))::int,
    count(*) filter (where not coalesce(b.ist_platzhalter, false))::int,
    count(*) filter (where coalesce(b.ist_platzhalter, false))::int
  from mitarbeiter_info i
  join benutzer b on b.aktiv and b.rolle is not null
    and ((coalesce(cardinality(i.gruppen), 0) = 0 and coalesce(cardinality(i.personen), 0) = 0)
      or b.recht_gruppe_id = any(i.gruppen) or b.id = any(i.personen))
  left join mitarbeiter_info_gelesen g on g.info_id = i.id and g.benutzer_id = b.id
  where i.id = any(p_ids) and recht_darf('verw', 'infos', 'anzeigen')
  group by i.id;
$function$;
grant execute on function public.mitarbeiter_info_lesezahlen(uuid[]) to authenticated;
notify pgrst, 'reload schema';
