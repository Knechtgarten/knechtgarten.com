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
-- Testdaten AAA-Testkunde (Verbindungen, Objekt, Pflege), angelegt 2026-12-02
delete from pflege_kunde_arbeit where kunde_kategorie_id::text like 'c1a0de00%';
delete from pflege_kunde_kategorie where id::text like 'c1a0de00%';
delete from pflege_kunde where notiz = 'TEST (Claude)';
delete from kunde_objekt where id = 'c1a0de00-0000-4000-8000-0000000000b1';
delete from kunde_beziehung where kunde_zu = 'f9837e58-175c-4ffb-9f6a-839ecc0dfafa' and kunde_von in ('557b3252-16df-4352-b954-7bcf3ba2831f','7e570000-0000-4000-8000-000000000001','7e570000-0000-4000-8000-000000000101');
commit;
select 'gelöscht' as status;

-- Handy-Kalender-Tests bei Stefan, 7.–18.12.2026 (angelegt 2026-12-05)
delete from planer_einsatz where person_id = '3e1b83cb-547d-47b3-b1d8-0605126a978c' and titel like 'TEST %' and notiz like 'Testeintrag%';
