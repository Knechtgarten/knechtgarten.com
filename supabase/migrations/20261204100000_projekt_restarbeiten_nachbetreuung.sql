-- Projekte: zwei neue Schritte (Stefan 2026-12-04)
--   «Restarbeiten/Nachbesserung» vor der Schlussrechnung: Pflegeanleitung übergeben + eigene Punkte (selbst eingetragene = Prio 1, im Tool)
--   «Nachbetreuung» nach der Zahlung: Google-Bewertung erstellt, In Fotoliste eingetragen + eigene Punkte

-- 1) Vorlage für neue Projekte (nur einmal einfügen)
update public.projekt_einstellung pe set vorlage = (
  select jsonb_agg(z.e order by z.o) from (
    select x.e, x.o * 10 as o from jsonb_array_elements(pe.vorlage) with ordinality x(e, o)
    union all
    select '{"t":"Restarbeiten/Nachbesserung","p":[{"k":"pflegeanleitung","t":"Pflegeanleitung übergeben"}]}'::jsonb,
           coalesce((select y.o * 10 - 5 from jsonb_array_elements(pe.vorlage) with ordinality y(e, o) where y.e->>'t' = 'Schlussrechnung'), 9990)
    union all
    select '{"t":"Nachbetreuung","p":[{"k":"google_bewertung","t":"Google-Bewertung erstellt"},{"k":"fotoliste","t":"In Fotoliste eingetragen"}]}'::jsonb,
           coalesce((select y.o * 10 + 5 from jsonb_array_elements(pe.vorlage) with ordinality y(e, o) where y.e->>'t' = 'Zahlung'), 9999)
  ) z)
where pe.id = 1 and not (pe.vorlage @> '[{"t":"Nachbetreuung"}]'::jsonb);

-- 2) laufende Projekte ergänzen (Gruppe zugeklappt wie bei neuen, Punkte direkt hinter dem Gruppentitel)
do $$
declare r record; g uuid; s numeric;
begin
  for r in select l.id as liste_id, pr.kunde_id, pr.projektleiter_id
           from pendenz_liste l join projekt pr on pr.id = l.projekt_id
           where l.art_id = 'projekt' and pr.archiviert_am is null loop
    if not exists (select 1 from pendenz_gruppe where liste_id = r.liste_id and titel = 'Restarbeiten/Nachbesserung') then
      select sortierung - 50 into s from pendenz_gruppe where liste_id = r.liste_id and titel = 'Schlussrechnung' limit 1;
      if s is null then select coalesce(max(sortierung), 0) + 100 into s from pendenz_gruppe where liste_id = r.liste_id; end if;
      insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (r.liste_id, 'Restarbeiten/Nachbesserung', s, true) returning id into g;
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt)
      values (r.liste_id, g, 'Pflegeanleitung übergeben', 0, s + 1, r.projektleiter_id, r.kunde_id, 'pflegeanleitung');
    end if;
    if not exists (select 1 from pendenz_gruppe where liste_id = r.liste_id and titel = 'Nachbetreuung') then
      select coalesce(max(sortierung), 0) + 100 into s from pendenz_gruppe where liste_id = r.liste_id;
      insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (r.liste_id, 'Nachbetreuung', s, true) returning id into g;
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt)
      values (r.liste_id, g, 'Google-Bewertung erstellt', 0, s + 1, r.projektleiter_id, r.kunde_id, 'google_bewertung'),
             (r.liste_id, g, 'In Fotoliste eingetragen', 0, s + 2, r.projektleiter_id, r.kunde_id, 'fotoliste');
    end if;
  end loop;
end $$;
