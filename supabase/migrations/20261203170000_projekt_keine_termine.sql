-- Stefan 2026-12-03: Das System legt nichts auf einen Tag (kein datum → nichts im Wann?-Rad / Heute).
-- In «Heute» bzw. auf einen Tag kommt nur, was man selber hinzieht. Die Automatik setzt nur noch «hoch» (rot).
update public.pendenz set datum = null, datum_seit = null
where datum is not null and liste_id in (select id from public.pendenz_liste where art_id = 'projekt');

create or replace function public.projekt_prio_pruefen() returns int
language plpgsql security definer set search_path = public as $$
declare v jsonb; r record; n int := 0;
begin
  select vorlage into v from projekt_einstellung where id = 1;
  for r in
    with regel as (select pt->>'k' as k, pt->'r'->>'nach' as nach, (pt->'r'->>'tage')::int as tage
                   from jsonb_array_elements(coalesce(v, '[]'::jsonb)) grp, jsonb_array_elements(grp->'p') pt where pt ? 'r'
                   union all select 'mat_bestellen', 'material_liste', 4),
         offen as (select p.id, p.prio_auto, p.liste_id, rg.nach, rg.tage, l.erstellt_am as start, pr.kunde_id, pr.zugesagt_am
                   from pendenz p join regel rg on rg.k = p.projekt_punkt
                   join pendenz_liste l on l.id = p.liste_id and l.art_id = 'projekt'
                   join projekt pr on pr.id = l.projekt_id and pr.archiviert_am is null
                   where not p.erledigt and p.prio_auto is null)
    select o.*, (case
        when o.nach = 'start' then o.start::date
        when o.nach = 'planer_start' then (select min(e.beginn)::date from planer_einsatz e where e.kunde_id = o.kunde_id and e.art = 'baustelle' and e.pflege_kunde_kategorie_id is null and e.beginn::date >= coalesce(o.zugesagt_am, o.start::date) - 30)
        when o.nach = 'planer_ende' then (select max(e.ende)::date from planer_einsatz e where e.kunde_id = o.kunde_id and e.art = 'baustelle' and e.pflege_kunde_kategorie_id is null and e.beginn::date >= coalesce(o.zugesagt_am, o.start::date) - 30)
        else (select max(v2.erledigt_am)::date from pendenz v2 where v2.liste_id = o.liste_id and v2.projekt_punkt = o.nach and v2.erledigt) end) + o.tage as faellig
    from offen o
  loop
    continue when r.faellig is null or r.faellig > current_date;
    update pendenz set prio = 1, prio_auto = now() where id = r.id; n := n + 1;
  end loop;
  return n;
end $$;
create or replace function public.projekt_kachel(p_projekt uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare pr projekt; b uuid; l uuid; g uuid; v jsonb; fr jsonb; grp jsonb; pt jsonb; i int := 0; j int; n int; kname text;
begin
  select * into pr from projekt where id = p_projekt; if pr.id is null then return null; end if;
  if pr.liste_id is not null then return pr.liste_id; end if;
  select id into b from pendenz_board where typ = 'projekte' limit 1;
  select name into kname from kunde where id = pr.kunde_id;
  select count(*) into n from pendenz_liste where board_id = b;
  insert into pendenz_liste (board_id, art_id, titel, bereich, x, y, projekt_id)
  values (b, 'projekt', coalesce(kname, pr.titel, 'Projekt'), 'mitte', 20, 20 + n * 20, pr.id) returning id into l;
  select vorlage, fristen into v, fr from projekt_einstellung where id = 1;
  for grp in select * from jsonb_array_elements(coalesce(v, '[]'::jsonb)) loop
    insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (l, grp->>'t', i * 100, true) returning id into g; j := 1;
    for pt in select * from jsonb_array_elements(coalesce(grp->'p', '[]'::jsonb)) loop
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt, datum)
      values (l, g, pt->>'t', 0, i * 100 + j, pr.projektleiter_id, pr.kunde_id, pt->>'k',
        null::date);
      j := j + 1;
    end loop;
    i := i + 1;
  end loop;
  update projekt set liste_id = l where id = pr.id;
  return l;
end $$;
