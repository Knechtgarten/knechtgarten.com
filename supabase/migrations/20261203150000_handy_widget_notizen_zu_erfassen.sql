-- Handy-Startseite: «Pendenzen (schlank)» ist seit 2026-12-03 das gleiche Widget wie «Pendenz erfassen»
update recht_gruppe set handy_widgets = array_replace(handy_widgets, 'notizen', 'erfassen') where 'notizen' = any(handy_widgets);
