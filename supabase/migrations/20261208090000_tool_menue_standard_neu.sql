-- Tool-Menü (2026-12-08): Neue Logins haben bei «Meine Tools» nur Kontakte, Pendenzen und Einsatzplaner,
-- alles andere unten bei «Weitere Tools» (jede Person holt sich selber hoch, was sie braucht).
-- Bestehende Logins behalten ihr bisheriges Menü: fehlende Zeilen werden mit an = true (alter Standard) ergänzt.

-- 1) Bisherige Logins (ausser Marco Gfeller, der wird auf den neuen Standard gesetzt): alter Standard festschreiben
insert into tool_menue (benutzer_id, app_key, sortierung, an)
select b.id, k.key, 1000 + k.nr, true
from benutzer b
cross join unnest(array['offerten','artikel','kunden','zeit','pend','plan','wissen','masch','werkzeuge','pool','bew','cad','doku','qrbest'])
  with ordinality as k(key, nr)
where coalesce(b.ist_platzhalter, false) = false and coalesce(b.ist_temporaer, false) = false
  and coalesce(b.name_dokumente, b.anzeigename) <> 'Marco Gfeller'
on conflict (benutzer_id, app_key) do nothing;

-- 2) Marco Gfeller: auf den neuen Standard
update tool_menue set an = app_key in ('kunden', 'pend', 'plan')
where benutzer_id in (select id from benutzer where coalesce(name_dokumente, anzeigename) = 'Marco Gfeller')
  and app_key not like '\_%';

-- 3) Neue Zeile beim ersten Öffnen eines Tools: nur die drei Standard-Tools bei «Meine Tools»
create or replace function public.tool_aufruf(p_key text)
returns void language sql security invoker set search_path = public as $$
  insert into tool_menue (benutzer_id, app_key, sortierung, an, aufrufe, zuletzt)
  values (auth.uid(), p_key, 1000, p_key in ('kunden', 'pend', 'plan'), 1, now())
  on conflict (benutzer_id, app_key) do update
    set aufrufe = tool_menue.aufrufe + case when tool_menue.zuletzt is null or tool_menue.zuletzt < now() - interval '20 minutes' then 1 else 0 end,
        zuletzt = now();
$$;
grant execute on function public.tool_aufruf(text) to authenticated;

select count(*)::text as zeilen from tool_menue;
