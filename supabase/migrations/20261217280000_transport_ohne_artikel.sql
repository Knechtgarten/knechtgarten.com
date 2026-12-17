-- Transport Natursteinplatten und Kranablad: Preise direkt in den Stufen, die neun Hilfsartikel fallen weg
begin;
update staffelstufe s set preis = a.vp_knecht, artikel_id = null, offerte_text = null
  from artikel a where a.id = s.artikel_id and s.staffelgruppe_id = (select id from staffelgruppe where name = 'transport_natursteinplatten_staffel');
update staffelgruppe set einheit = 't' where name = 'transport_natursteinplatten_staffel';
with g as (insert into staffelgruppe (name, titel, kategorie, abrechnung_modus, einheit)
  values ('kranablad_natursteine', 'Kranablad Natursteine', 'logistik', 'pro_einheit_total', 't') returning id),
 s as (insert into staffelstufe (staffelgruppe_id, menge_von, menge_bis, preis, reihenfolge) select id, 0, null, 28, 1 from g)
update ressourcenzeile set staffelgruppe_id = (select id from g), artikel_id = null, bezeichnung_override = null
  where artikel_id = (select id from artikel where artikelnummer_knecht = 'FONTAR_KRANABLAD_BELAG');
delete from artikel where artikelnummer_knecht = 'FONTAR_KRANABLAD_BELAG' or artikelnummer_knecht ~ '^FONTAR_TRANSPORT_[1-8]$';
commit;
