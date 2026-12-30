-- CAD-Tool entfernt (ersetzt durch «Pläne», Tabelle pruef_plan). Die Tabelle cad_plan bleibt, bis der letzte Plan freigegeben ist.
delete from public.recht_eintrag where tool_key = 'cad' or (tool_key = 'handy' and bereich_key = 'cad');
delete from public.modul_sichtbarkeit where modul_key = 'cad';
update public.modul_sichtbarkeit set name = 'Bewilligung', kurzname = 'Bewilligung', titel_mittel = 'Bewilligung' where modul_key = 'bewilligungen';
