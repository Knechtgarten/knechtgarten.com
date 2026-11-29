-- Lesestand: auch Mitarbeitende ohne Login (Platzhalter) zeigen, damit klar ist, wer die Info gar nicht sieht (2026-11-29)
drop function if exists public.mitarbeiter_info_lesestand(uuid);
create function public.mitarbeiter_info_lesestand(p_info uuid)
 returns table(benutzer_id uuid, name text, gelesen_am timestamp with time zone, login boolean)
 language sql stable security definer set search_path to 'public'
as $function$
  select b.id, coalesce(nullif(b.anzeigename, ''), b.email), g.gelesen_am, not coalesce(b.ist_platzhalter, false)
  from mitarbeiter_info i
  join benutzer b on b.aktiv and b.rolle is not null
    and ((coalesce(cardinality(i.gruppen), 0) = 0 and coalesce(cardinality(i.personen), 0) = 0)
      or b.recht_gruppe_id = any(i.gruppen) or b.id = any(i.personen))
  left join mitarbeiter_info_gelesen g on g.info_id = i.id and g.benutzer_id = b.id
  where i.id = p_info and recht_darf('verw', 'infos', 'anzeigen')
  order by coalesce(b.ist_platzhalter, false), g.gelesen_am is null, 2;
$function$;
grant execute on function public.mitarbeiter_info_lesestand(uuid) to authenticated;
