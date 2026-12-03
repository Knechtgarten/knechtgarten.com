-- Projekte: «Planungskosten verrechnet» gehört zur Auftragsbestätigung; automatische Einstufung «hoch» (rot) nach Stefans Regeln (2026-12-03)
-- Regel pro Punkt: r = { nach: 'start' (Kachel erstellt) | <projekt_punkt des Vorgängers, zählt ab dessen Erledigung>, tage: n }
-- Fällig (Basis + Tage): Termin (datum) wird gesetzt, falls noch keiner da ist; ab dem Tag wird der Punkt einmalig rot (prio 1).
-- Einmal automatisch rot gesetzt, wird nicht nochmals gesetzt (prio_auto), damit man es von Hand zurücknehmen kann.
-- AVOR, Vorarbeitertermin, Akonto, Schlussrechnung, Zahlung: noch keine Regeln (später abhängig vom Einsatzplaner).

update public.projekt_einstellung set vorlage = '[
  {"t":"Auftragsbestätigung","p":[{"k":"ab_versendet","t":"AB versendet","r":{"nach":"start","tage":8}},{"k":"ab_erhalten","t":"AB unterschrieben zurück","r":{"nach":"ab_versendet","tage":8}},{"k":"planung","t":"Planungskosten verrechnet","r":{"nach":"ab_erhalten","tage":8}}]},
  {"t":"Baubewilligung","p":[{"k":"auftrag","t":"Auftrag für Baubewilligung vom Kunden"},{"k":"fertig","t":"Gesuch fertiggestellt","r":{"nach":"auftrag","tage":20}},{"k":"unterschrift","t":"An den Kunden zur Unterschrift","r":{"nach":"auftrag","tage":20}},{"k":"eingereicht","t":"Bei der Gemeinde eingereicht","r":{"nach":"unterschrift","tage":10}},{"k":"bb_erhalten","t":"Bewilligung erhalten"},{"k":"bb_kosten","t":"Bewilligungskosten verrechnet","r":{"nach":"eingereicht","tage":10}}]},
  {"t":"AVOR","p":[{"k":"material","t":"Material bestellt","f":"avor_ohne_baustart"},{"k":"sub","t":"Subunternehmer bestellt"},{"k":"kunde","t":"Kunde über Termin informiert"},{"k":"leitungen","t":"Leitungspläne geprüft"},{"k":"maschinen","t":"Maschinen und Mulden reserviert"}]},
  {"t":"Vorarbeitertermin","p":[{"k":"va_vereinbart","t":"Termin vereinbart"},{"k":"va_am","t":"Termin durchgeführt"}]},
  {"t":"Akonto","p":[{"k":"ak1","t":"1. Akonto gestellt"}]},
  {"t":"Schlussrechnung","p":[{"k":"sr_erstellt","t":"Schlussrechnung erstellt"},{"k":"sr_versendet","t":"Schlussrechnung versendet"}]},
  {"t":"Zahlung","p":[{"k":"za_bezahlt","t":"Zahlung eingegangen"}]}
]'::jsonb where id = 1;

alter table public.pendenz add column if not exists prio_auto timestamptz;

-- laufende Projekte: «Planungskosten verrechnet» in die Gruppe Auftragsbestätigung (ans Ende), alte Fristen-Termine der AB/BB-Punkte weg
update public.pendenz p set gruppe_id = g.id, sortierung = g.sortierung + 3
from public.pendenz_gruppe g
where p.projekt_punkt = 'planung' and g.liste_id = p.liste_id and g.titel = 'Auftragsbestätigung'
  and p.liste_id in (select id from public.pendenz_liste where art_id = 'projekt');
update public.pendenz set datum = null, datum_seit = null
where projekt_punkt in ('ab_versendet', 'eingereicht') and not erledigt and liste_id in (select id from public.pendenz_liste where art_id = 'projekt');

create or replace function public.projekt_prio_pruefen() returns int
language plpgsql security definer set search_path = public as $$
declare v jsonb; r record; n int := 0;
begin
  select vorlage into v from projekt_einstellung where id = 1;
  for r in
    with regel as (select pt->>'k' as k, pt->'r'->>'nach' as nach, (pt->'r'->>'tage')::int as tage
                   from jsonb_array_elements(coalesce(v, '[]'::jsonb)) grp, jsonb_array_elements(grp->'p') pt where pt ? 'r'),
         offen as (select p.id, p.datum, p.prio, p.prio_auto, p.liste_id, rg.nach, rg.tage, l.erstellt_am as start
                   from pendenz p join regel rg on rg.k = p.projekt_punkt
                   join pendenz_liste l on l.id = p.liste_id and l.art_id = 'projekt'
                   join projekt pr on pr.id = l.projekt_id and pr.archiviert_am is null
                   where not p.erledigt)
    select o.*, (case when o.nach = 'start' then o.start::date
                      else (select max(v2.erledigt_am)::date from pendenz v2 where v2.liste_id = o.liste_id and v2.projekt_punkt = o.nach and v2.erledigt) end) + o.tage as faellig
    from offen o
  loop
    continue when r.faellig is null;   -- Vorgänger noch nicht erledigt
    if r.datum is null then update pendenz set datum = r.faellig where id = r.id; end if;
    if r.faellig <= current_date and r.prio_auto is null then
      update pendenz set prio = 1, prio_auto = now() where id = r.id; n := n + 1;
    end if;
  end loop;
  return n;
end $$;
grant execute on function public.projekt_prio_pruefen() to authenticated;

-- jeden Morgen um 05:00 (UTC 04:00) prüfen
select cron.unschedule('projekt-prio') where exists (select 1 from cron.job where jobname = 'projekt-prio');
select cron.schedule('projekt-prio', '0 4 * * *', 'select public.projekt_prio_pruefen()');
select public.projekt_prio_pruefen();
