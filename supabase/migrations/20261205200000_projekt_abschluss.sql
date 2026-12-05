-- Projekte: neue Gruppe «Abschluss» zwischen Zahlung und Garantie (Stefan 2026-12-05)
--   Abschluss: Google-Bewertung, Fotoliste, Dauerpflegekunde erfassen, Anlage erfassen
--   Garantie und Nachbetreuung bleibt als eigene Gruppe, aber leer (nur eigene Punkte)

-- 1) Vorlage: Garantie leeren, Abschluss vor Garantie einfügen
update public.projekt_einstellung pe set vorlage = (
  select jsonb_agg(z.e order by z.o) from (
    select case when x.e->>'t' = 'Garantie und Nachbetreuung' then jsonb_set(x.e, '{p}', '[]'::jsonb) else x.e end as e, x.o * 10 as o
      from jsonb_array_elements(pe.vorlage) with ordinality x(e, o)
    union all
    select '{"t":"Abschluss","p":[{"k":"google_bewertung","t":"Google-Bewertung erstellen"},{"k":"fotoliste","t":"In Fotoliste eingetragen"},{"k":"dauerpflege","t":"Als Dauerpflegekunde erfassen"},{"k":"anlage","t":"Anlage erfassen"}]}'::jsonb,
           coalesce((select y.o * 10 + 5 from jsonb_array_elements(pe.vorlage) with ordinality y(e, o) where y.e->>'t' = 'Zahlung'), 9999)
  ) z)
where pe.id = 1 and not (pe.vorlage @> '[{"t":"Abschluss"}]'::jsonb);

-- 2) laufende Projekte: Abschluss-Gruppe vor Garantie, Bewertung/Fotoliste dorthin verschieben, zwei neue Punkte
do $$
declare r record; g uuid; s numeric; gg uuid; gs numeric;
begin
  for r in select l.id as liste_id, pr.kunde_id, pr.projektleiter_id
           from pendenz_liste l join projekt pr on pr.id = l.projekt_id
           where l.art_id = 'projekt' and pr.archiviert_am is null loop
    if exists (select 1 from pendenz_gruppe where liste_id = r.liste_id and titel = 'Abschluss') then continue; end if;
    select id, sortierung into gg, gs from pendenz_gruppe where liste_id = r.liste_id and titel = 'Garantie und Nachbetreuung' limit 1;
    if gg is not null then
      s := coalesce((select max(sortierung) from pendenz_gruppe where liste_id = r.liste_id and sortierung < gs), gs - 100);
      s := (s + gs) / 2;
    else
      select coalesce(max(sortierung), 0) + 100 into s from pendenz_gruppe where liste_id = r.liste_id;
    end if;
    insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (r.liste_id, 'Abschluss', s, true) returning id into g;
    -- Punkte zwischen Abschluss-Titel und Garantie-Titel einsortieren
    update pendenz set gruppe_id = g, sortierung = s + (case projekt_punkt when 'google_bewertung' then 0.1 else 0.2 end) * coalesce(gs - s, 100) / 1
      where liste_id = r.liste_id and projekt_punkt in ('google_bewertung', 'fotoliste');
    insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt)
    values (r.liste_id, g, 'Als Dauerpflegekunde erfassen', 0, s + 0.3 * coalesce(gs - s, 100), r.projektleiter_id, r.kunde_id, 'dauerpflege'),
           (r.liste_id, g, 'Anlage erfassen', 0, s + 0.4 * coalesce(gs - s, 100), r.projektleiter_id, r.kunde_id, 'anlage');
  end loop;
end $$;

select (select count(*) from pendenz_gruppe where titel = 'Abschluss') abschluss_gruppen,
       (select count(*) from pendenz p join pendenz_gruppe g on g.id = p.gruppe_id where g.titel = 'Garantie und Nachbetreuung') noch_in_garantie;
