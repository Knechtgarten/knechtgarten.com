-- Neue Rechte-Gruppe «Büro + HR» (Entscheid Stefan 2026-12-09): gleiche Rechte wie «Projektleiter / Büroteam»,
-- aber nur sie hat Zeit › «Zeiten aller Mitarbeitenden» (Planer › Personal, Anstellung & Zeit). Benu wird verschoben.

insert into recht_gruppe (schluessel, name, bereich, ist_admin, rolle_alt, ist_standard_fuer_rolle, sortierung, handy_widgets, pendenzen_ansicht, tool_hinweise)
select 'buero_hr', 'Büro + HR', bereich, false, rolle_alt, false, sortierung + 1, handy_widgets, pendenzen_ansicht, tool_hinweise
from recht_gruppe where schluessel = 'buero'
and not exists (select 1 from recht_gruppe where schluessel = 'buero_hr');

insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert)
select h.id, e.tool_key, e.bereich_key, e.aktion, e.wert
from recht_eintrag e
join recht_gruppe b on b.id = e.gruppe_id and b.schluessel = 'buero'
cross join recht_gruppe h where h.schluessel = 'buero_hr'
and not exists (select 1 from recht_eintrag x where x.gruppe_id = h.id);

update recht_eintrag e set wert = case when g.schluessel = 'buero_hr' then 'J' else 'N' end
from recht_gruppe g
where g.id = e.gruppe_id and g.schluessel in ('buero', 'buero_hr') and e.tool_key = 'zeit' and e.bereich_key = 'verwalten' and e.aktion = 'an';

update benutzer set recht_gruppe_id = (select id from recht_gruppe where schluessel = 'buero_hr')
where anzeigename = 'Benu' and recht_gruppe_id = (select id from recht_gruppe where schluessel = 'buero');
