-- Löscht alle Testdaten aus tools/testdaten_dez2026.sql (Liste in Tabelle «testdaten»). Vor dem Go-live am 1.1.2027 ausführen.
begin;
delete from mitarbeiter_info_gelesen where info_id in (select id from testdaten where tabelle = 'mitarbeiter_info');
delete from mitarbeiter_info where id in (select id from testdaten where tabelle = 'mitarbeiter_info');
delete from pendenz where id in (select id from testdaten where tabelle = 'pendenz');
delete from planer_einsatz_info where id in (select id from testdaten where tabelle = 'planer_einsatz_info');
delete from planer_einsatz_info where einsatz_id in (select id from testdaten where tabelle = 'planer_einsatz');
delete from pendenz where planer_einsatz_id in (select id from testdaten where tabelle = 'planer_einsatz');
delete from planer_einsatz where id in (select id from testdaten where tabelle = 'planer_einsatz');
delete from testdaten;
commit;
select 'gelöscht' as status;
