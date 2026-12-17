-- Testeinträge vom 17.12.2026 in Offerten und Projekte (Pendenzen-Tool) löschen. Auch Punkte, die seither in den Test-Projekten dazukamen.
delete from pendenz where liste_id in (select id from testdaten where tabelle = 'pendenz_liste');
delete from pendenz where id in (select id from testdaten where tabelle = 'pendenz');
delete from projekt where id in (select id from testdaten where tabelle = 'projekt');
delete from pendenz_liste where id in (select id from testdaten where tabelle = 'pendenz_liste');
delete from testdaten where tabelle in ('pendenz', 'projekt', 'pendenz_liste');
