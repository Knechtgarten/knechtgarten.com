-- Projekte (2026-12-03): eigene Gruppe «Material» (Materialliste erstellen, 14 T nach AB zurück) vor AVOR;
-- Regeln abhängig vom Einsatzplaner: Projektstart = erster Baustellen-Einsatz des Kunden ab Zusage, Projektschluss = letzter.
-- AVOR 30 T vor Start, Termin vereinbart 21 T vor Start, Akonto 7 T vor Start, Schlussrechnung erstellt 5 T nach Schluss.
-- Bestell-Punkte aus der Materialliste (projekt_punkt 'mat_bestellen') 4 T nach «Materialliste erstellen».
-- Planer-Regeln: solange nicht rot, wandert der Termin mit dem Planer mit; einmal rot bleibt rot (bis abgehakt).

update public.projekt_einstellung set vorlage = '[
  {"t":"Auftragsbestätigung","p":[{"k":"ab_versendet","t":"AB versendet","r":{"nach":"start","tage":8}},{"k":"ab_erhalten","t":"AB unterschrieben zurück","r":{"nach":"ab_versendet","tage":8}},{"k":"planung","t":"Planungskosten verrechnet","r":{"nach":"ab_erhalten","tage":8}}]},
  {"t":"Baubewilligung","p":[{"k":"auftrag","t":"Auftrag für Baubewilligung vom Kunden"},{"k":"fertig","t":"Gesuch fertiggestellt","r":{"nach":"auftrag","tage":20}},{"k":"unterschrift","t":"An den Kunden zur Unterschrift","r":{"nach":"auftrag","tage":20}},{"k":"eingereicht","t":"Bei der Gemeinde eingereicht","r":{"nach":"unterschrift","tage":10}},{"k":"bb_erhalten","t":"Bewilligung erhalten"},{"k":"bb_kosten","t":"Bewilligungskosten verrechnet","r":{"nach":"eingereicht","tage":10}}]},
  {"t":"Material","p":[{"k":"material_liste","t":"Materialliste erstellen","r":{"nach":"ab_erhalten","tage":14}}]},
  {"t":"AVOR","p":[{"k":"sub","t":"Subunternehmer bestellt","r":{"nach":"planer_start","tage":-30}},{"k":"kunde","t":"Kunde über Termin informiert","r":{"nach":"planer_start","tage":-30}},{"k":"leitungen","t":"Leitungspläne geprüft","r":{"nach":"planer_start","tage":-30}},{"k":"maschinen","t":"Maschinen und Mulden reserviert","r":{"nach":"planer_start","tage":-30}}]},
  {"t":"Vorarbeitertermin","p":[{"k":"va_vereinbart","t":"Termin vereinbart","r":{"nach":"planer_start","tage":-21}},{"k":"va_am","t":"Termin durchgeführt"}]},
  {"t":"Akonto","p":[{"k":"ak1","t":"1. Akonto gestellt","r":{"nach":"planer_start","tage":-7}}]},
  {"t":"Schlussrechnung","p":[{"k":"sr_erstellt","t":"Schlussrechnung erstellt","r":{"nach":"planer_ende","tage":5}},{"k":"sr_versendet","t":"Schlussrechnung versendet"}]},
  {"t":"Zahlung","p":[{"k":"za_bezahlt","t":"Zahlung eingegangen"}]}
]'::jsonb where id = 1;

-- laufende Projekte: Gruppe «Material» zwischen Baubewilligung und AVOR, alter Punkt «Material bestellt» wird zu «Materialliste erstellen»
do $$
declare l record; g uuid; s numeric;
begin
  for l in select pl.id, pr.projektleiter_id, pr.kunde_id from pendenz_liste pl join projekt pr on pr.id = pl.projekt_id where pl.art_id = 'projekt'
           and not exists (select 1 from pendenz_gruppe x where x.liste_id = pl.id and x.titel = 'Material') loop
    select sortierung - 50 into s from pendenz_gruppe where liste_id = l.id and titel = 'AVOR';
    insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (l.id, 'Material', coalesce(s, 250), true) returning id into g;
    update pendenz set gruppe_id = g, sortierung = coalesce(s, 250) + 1, titel = 'Materialliste erstellen', projekt_punkt = 'material_liste', datum = null, datum_seit = null
    where liste_id = l.id and projekt_punkt = 'material';
    if not found then
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt)
      values (l.id, g, 'Materialliste erstellen', 0, coalesce(s, 250) + 1, l.projektleiter_id, l.kunde_id, 'material_liste');
    end if;
  end loop;
end $$;

create or replace function public.projekt_prio_pruefen() returns int
language plpgsql security definer set search_path = public as $$
declare v jsonb; r record; n int := 0;
begin
  select vorlage into v from projekt_einstellung where id = 1;
  for r in
    with regel as (select pt->>'k' as k, pt->'r'->>'nach' as nach, (pt->'r'->>'tage')::int as tage
                   from jsonb_array_elements(coalesce(v, '[]'::jsonb)) grp, jsonb_array_elements(grp->'p') pt where pt ? 'r'
                   union all select 'mat_bestellen', 'material_liste', 4),
         offen as (select p.id, p.datum, p.prio_auto, p.liste_id, rg.nach, rg.tage, l.erstellt_am as start, pr.kunde_id, pr.zugesagt_am
                   from pendenz p join regel rg on rg.k = p.projekt_punkt
                   join pendenz_liste l on l.id = p.liste_id and l.art_id = 'projekt'
                   join projekt pr on pr.id = l.projekt_id and pr.archiviert_am is null
                   where not p.erledigt),
         planer as (select e.kunde_id, min(e.beginn)::date as anfang, max(e.ende)::date as schluss
                    from planer_einsatz e where e.art = 'baustelle' and e.kunde_id is not null and e.pflege_kunde_kategorie_id is null
                    group by e.kunde_id)
    select o.*, (case
        when o.nach = 'start' then o.start::date
        when o.nach = 'planer_start' then (select min(e.beginn)::date from planer_einsatz e where e.kunde_id = o.kunde_id and e.art = 'baustelle' and e.pflege_kunde_kategorie_id is null and e.beginn::date >= coalesce(o.zugesagt_am, o.start::date) - 30)
        when o.nach = 'planer_ende' then (select max(e.ende)::date from planer_einsatz e where e.kunde_id = o.kunde_id and e.art = 'baustelle' and e.pflege_kunde_kategorie_id is null and e.beginn::date >= coalesce(o.zugesagt_am, o.start::date) - 30)
        else (select max(v2.erledigt_am)::date from pendenz v2 where v2.liste_id = o.liste_id and v2.projekt_punkt = o.nach and v2.erledigt) end) + o.tage as faellig
    from offen o
  loop
    continue when r.faellig is null;   -- Vorgänger offen bzw. noch nicht im Planer
    if r.prio_auto is null then
      -- noch nicht rot: Termin setzen; bei Planer-Regeln wandert er mit dem Planer mit
      if r.datum is null or (r.nach in ('planer_start', 'planer_ende') and r.datum is distinct from r.faellig) then
        update pendenz set datum = r.faellig, datum_seit = null where id = r.id;
      end if;
      if r.faellig <= current_date then update pendenz set prio = 1, prio_auto = now() where id = r.id; n := n + 1; end if;
    end if;
  end loop;
  return n;
end $$;
select public.projekt_prio_pruefen();
