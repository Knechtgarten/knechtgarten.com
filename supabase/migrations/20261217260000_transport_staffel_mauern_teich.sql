-- Staffelpreise Transport Natursteinplatten auch in «Mauern» und «Naturteich/Schwimmteich», Kranablad Mauern 28 CHF/t
begin;
update ressourcenzeile r set artikel_id = null, mindestmenge = null,
    staffelgruppe_id = (select id from staffelgruppe where name = 'transport_natursteinplatten_staffel')
  from teilschritt t join arbeitsschritt a on a.id = t.arbeitsschritt_id
  where t.id = coalesce(r.teilschritt_id, (select f.teilschritt_id from auswahloption o join auswahlfeld f on f.id = o.auswahlfeld_id where o.id = r.option_id))
    and a.offertentyp_id in ('e1151980-a708-4a62-a555-e15853ed48c9','bcc55d19-7e61-4fc8-80d0-0889c3148896')
    and r.artikel_id = '51b77714-b1e1-4d6f-9ccb-00019b444843';
update ressourcenzeile set artikel_id = (select id from artikel where artikelnummer_knecht = 'FONTAR_KRANABLAD_BELAG'), bezeichnung_override = 'Kranablad Natursteine'
  where id = '2949881e-ab77-4137-8f96-d9f89fd6fd38';
update auswahloption set hinweistext = replace(hinweistext, 'Kranablad kostet 24 CHF je Tonne.', 'Kranablad: 28 CHF je Tonne (Verkauf).')
  where id = 'e95e9364-89a3-40c8-95ae-6abdb1cc972c';
commit;
update artikel set bezeichnung = 'Kranablad Natursteine' where artikelnummer_knecht = 'FONTAR_KRANABLAD_BELAG';
