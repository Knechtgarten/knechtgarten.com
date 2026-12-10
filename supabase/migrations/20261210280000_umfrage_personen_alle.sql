-- Umfragen (2026-12-10): alle aktiven Mitarbeitenden zur Auswahl, auch ohne Login (ohne_login = true → Büro füllt für sie aus)
drop function if exists public.umfrage_personen();
create or replace function public.umfrage_personen()
returns table (id uuid, name text, gruppe_id uuid, gruppe text, kleider jsonb, ohne_login boolean)
language sql security definer stable set search_path = public as $$
  select b.id, coalesce(nullif(b.name_dokumente, ''), b.anzeigename, b.email), b.recht_gruppe_id, g.name, coalesce(b.kleider, '{}'::jsonb), coalesce(b.ist_platzhalter, false)
  from benutzer b left join recht_gruppe g on g.id = b.recht_gruppe_id
  where ist_buero_oder_admin() and coalesce(b.aktiv, true)
    and (b.austritt is null or b.austritt >= current_date)
  order by 2;
$$;
grant execute on function public.umfrage_personen() to authenticated;
