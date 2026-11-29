-- Widget «Pendenzen» (schlank) speichert in die normalen Pendenzen; eigene Notiz-Tabelle entfällt (war leer) (2026-11-29)
drop table if exists mitarbeiter_notiz;
-- Vorarbeiter, Hilfsarbeitende, Temporär: «Pendenz erfassen» → «Pendenzen» (schlank); Poolservice/Büro behalten das volle
update recht_gruppe set handy_widgets = array_replace(handy_widgets, 'erfassen', 'notizen')
  where name in ('Vorarbeiter Bau', 'Vorarbeiter Pflege', 'Hilfsarbeitende', 'Temporär') and 'erfassen' = any(handy_widgets);
select name, handy_widgets from recht_gruppe order by sortierung;
