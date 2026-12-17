-- Kranablad Mauern: gleiche Tonnen wie «Transport Natursteinplatten»; ohne Transportzeile (franko) gilt weiter die Formel Mauergewicht
update ressourcenzeile set menge_wie_staffelgruppe_id = (select id from staffelgruppe where name = 'transport_natursteinplatten_staffel')
  where id = '2949881e-ab77-4137-8f96-d9f89fd6fd38';
update auswahloption set hinweistext = 'Fontarocca liefert in der Regel ohne Ablad (Polen-, Portugal- und Lusernaquader auf Paletten). Kranablad: 28 CHF je Tonne (Verkauf). Menge = gleiche Tonnen wie «Transport Natursteinplatten». Ohne diese Zeile (z. B. Polengranit franko): Fläche x 1 t/m²; bei 40er/50er ist es schwerer (1.15 / 1.3 t/m²), dann die Menge in der Offerte anpassen.'
  where id = 'e95e9364-89a3-40c8-95ae-6abdb1cc972c';
