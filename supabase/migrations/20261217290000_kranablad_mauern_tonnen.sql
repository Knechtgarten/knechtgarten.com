-- Kranablad Mauern: gleiche Tonnen wie «Transport Natursteinplatten» statt Mauerfläche x 1 t/m²
update ressourcenzeile set menge_ausdruck = '{"lit": 0}', menge_formel_modus = null, menge_formel_text = null, menge_formel_baukasten_ausdruck = null,
  menge_wie_staffelgruppe_id = (select id from staffelgruppe where name = 'transport_natursteinplatten_staffel')
  where id = '2949881e-ab77-4137-8f96-d9f89fd6fd38';
update auswahloption set hinweistext = 'Fontarocca liefert in der Regel ohne Ablad (Polen-, Portugal- und Lusernaquader auf Paletten). Kranablad: 28 CHF je Tonne (Verkauf). Menge = gleiche Tonnen wie «Transport Natursteinplatten».'
  where id = 'e95e9364-89a3-40c8-95ae-6abdb1cc972c';
