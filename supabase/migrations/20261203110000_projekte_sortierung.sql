-- Projekt-Kacheln: Gruppentitel und Pendenzen teilen sich EINE Reihenfolge (sortierung) – Gruppe i = i*100, ihre Punkte i*100+1 …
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
    insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (l, grp->>'t', i * 100, false) returning id into g; j := 1;
    for pt in select * from jsonb_array_elements(coalesce(grp->'p', '[]'::jsonb)) loop
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt, datum)
      values (l, g, pt->>'t', 0, i * 100 + j, pr.projektleiter_id, pr.kunde_id, pt->>'k',
        case when pt ? 'f' and fr ? (pt->>'f') then coalesce(pr.zugesagt_am, current_date) + (fr->>(pt->>'f'))::int end);
      j := j + 1;
    end loop;
    i := i + 1;
  end loop;
  update projekt set liste_id = l where id = pr.id;
  return l;
end $$;

-- bestehende Projekt-Kacheln umnummerieren
with g as (select id, liste_id, row_number() over (partition by liste_id order by sortierung) - 1 as i from pendenz_gruppe
           where liste_id in (select id from pendenz_liste where art_id = 'projekt'))
update pendenz_gruppe x set sortierung = g.i * 100 from g where x.id = g.id;
with p as (select pz.id, gr.sortierung as gs, row_number() over (partition by pz.gruppe_id order by pz.sortierung, pz.erstellt_am) as j
           from pendenz pz join pendenz_gruppe gr on gr.id = pz.gruppe_id
           where pz.liste_id in (select id from pendenz_liste where art_id = 'projekt'))
update pendenz x set sortierung = p.gs + p.j from p where x.id = p.id;
