-- Polengranit franko: Gewicht pro m² je Steingrösse (30er 1.0 / 40er 1.15 / 50er 1.3 t) nur fürs Kranablad
begin;
alter table staffelgruppe drop constraint staffelgruppe_abrechnung_modus_check;
alter table staffelgruppe add constraint staffelgruppe_abrechnung_modus_check check (abrechnung_modus in ('pauschale','pro_einheit','pro_einheit_total','nur_menge'));
with g as (insert into staffelgruppe (name, titel, kategorie, abrechnung_modus, einheit)
  values ('natursteine_franko_gewicht', 'Gewicht franko (nur für Kranablad)', 'logistik', 'nur_menge', 't') returning id)
insert into ressourcenzeile (option_id, kategorie, staffelgruppe_id, menge_ausdruck, reihenfolge)
  select o.id, 'logistik', g.id, jsonb_build_object('lit', case left(o.name, 2) when '30' then 1.0 when '40' then 1.15 else 1.3 end),
    coalesce((select max(reihenfolge) from ressourcenzeile where option_id = o.id), 0) + 1
  from g, auswahloption o join auswahlfeld f on f.id = o.auswahlfeld_id join teilschritt t on t.id = f.teilschritt_id join arbeitsschritt a on a.id = t.arbeitsschritt_id
  where t.name = 'Polengranit Grossmengen franko' and a.offertentyp_id = 'e1151980-a708-4a62-a555-e15853ed48c9';
update auswahloption set hinweistext = 'Fontarocca liefert in der Regel ohne Ablad (Polen-, Portugal- und Lusernaquader auf Paletten). Kranablad: 28 CHF je Tonne (Verkauf). Die Tonnen kommen automatisch aus dem Transport und aus dem Polengranit franko (30er 1 t, 40er 1.15 t, 50er 1.3 t pro m²).'
  where id = 'e95e9364-89a3-40c8-95ae-6abdb1cc972c';
commit;
