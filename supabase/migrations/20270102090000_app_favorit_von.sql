-- Vorschau «Handy-Ansichten»: Admin liest die Schnellzugriff-Auswahl der gewählten Person (app_favorit selbst bleibt nur für die eigene Person lesbar)
create or replace function public.app_favorit_von(p_person uuid) returns setof text
language sql stable security definer set search_path = public as $$
  select f.app_key from app_favorit f where f.benutzer_id = p_person and public.ist_admin() order by f.sortierung, f.erstellt_am $$;
revoke all on function public.app_favorit_von(uuid) from public, anon;
grant execute on function public.app_favorit_von(uuid) to authenticated;
