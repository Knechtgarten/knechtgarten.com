-- Transport Natursteinplatten: Staffelpreise (Verkauf) aus dem Total aller Platten einer Offerte, plus Kranablad Beläge 28 CHF/t.
-- Gilt für die Vorlage «Beläge, Hartflächen»; Mauern und Teich bleiben beim bisherigen Artikel.
begin;
alter table staffelgruppe drop constraint staffelgruppe_abrechnung_modus_check;
alter table staffelgruppe add constraint staffelgruppe_abrechnung_modus_check check (abrechnung_modus in ('pauschale','pro_einheit','pro_einheit_total'));
-- bewusst ohne Fremdschlüssel: ein zweiter Verweis auf staffelgruppe würde die Abfragen der Tools mehrdeutig machen
alter table ressourcenzeile add column if not exists menge_wie_staffelgruppe_id uuid;
comment on column ressourcenzeile.menge_wie_staffelgruppe_id is 'Menge = Total dieser Staffelung (Modus pro_einheit_total), z.B. Kranablad = gleiche Tonnen wie der Transport';

do $$
declare
  v_lief uuid; v_sg uuid; v_art uuid; v_as uuid; v_ts uuid; v_af uuid; v_opt uuid; s record;
  v_vorlage constant uuid := 'ae8cece8-1768-4507-9405-5a5d3a6fb81d';
  v_alt constant uuid := '51b77714-b1e1-4d6f-9ccb-00019b444843';
begin
  select lieferant_id into v_lief from artikel where id = v_alt;
  insert into staffelgruppe (name, titel, kategorie, abrechnung_modus)
    values ('transport_natursteinplatten_staffel', 'Transport Natursteinplatten', 'logistik', 'pro_einheit_total') returning id into v_sg;
  for s in select * from (values (1,0,1,250,'bis 1 t'),(2,1,2,200,'bis 2 t'),(3,2,3,150,'bis 3 t'),(4,3,5,130,'bis 5 t'),
      (5,5,7,120,'bis 7 t'),(6,7,10,110,'bis 10 t'),(7,10,20,90,'bis 20 t'),(8,20,null,70,'über 20 t')) x(nr,von,bis,preis,txt) loop
    insert into artikel (lieferant_id, kategorie, artikelnummer_lieferant, artikelnummer_knecht, bezeichnung, einheit, vp_knecht, waehrung, preis_gesperrt, sync_offertentool, sync_webtool, sync_easybill, haendischer_abgleich)
      values (v_lief, 'logistik', 'TRANSPORT_'||s.nr, 'FONTAR_TRANSPORT_'||s.nr, 'Transport Natursteinplatten '||s.txt, 't', s.preis, 'CHF', true, false, false, false, true) returning id into v_art;
    insert into staffelstufe (staffelgruppe_id, menge_von, menge_bis, artikel_id, reihenfolge, offerte_text)
      values (v_sg, s.von, s.bis, v_art, s.nr, 'Transport Natursteinplatten');
  end loop;

  update ressourcenzeile r set artikel_id = null, staffelgruppe_id = v_sg, mindestmenge = null
    from auswahloption o join auswahlfeld f on f.id = o.auswahlfeld_id join teilschritt t on t.id = f.teilschritt_id join arbeitsschritt a on a.id = t.arbeitsschritt_id
    where o.id = r.option_id and a.offertentyp_id = v_vorlage and r.artikel_id = v_alt;

  insert into artikel (lieferant_id, kategorie, artikelnummer_lieferant, artikelnummer_knecht, bezeichnung, einheit, ep_lieferant, vp_knecht, waehrung, preis_gesperrt, sync_offertentool, sync_webtool, sync_easybill, haendischer_abgleich)
    values (v_lief, 'logistik', 'KRANABLAD_BELAG', 'FONTAR_KRANABLAD_BELAG', 'Kranablad Natursteinplatten', 't', 24, 28, 'CHF', true, false, false, false, true) returning id into v_art;
  insert into arbeitsschritt (offertentyp_id, name, reihenfolge)
    select v_vorlage, 'Kranablad Beläge', max(reihenfolge) + 1 from arbeitsschritt where offertentyp_id = v_vorlage returning id into v_as;
  insert into teilschritt (arbeitsschritt_id, name, reihenfolge) values (v_as, 'Kranablad Beläge', 1) returning id into v_ts;
  insert into auswahlfeld (teilschritt_id, name, reihenfolge) values (v_ts, 'Kranablad Beläge', 1) returning id into v_af;
  insert into auswahloption (auswahlfeld_id, name, reihenfolge, beschreibung, ist_standard)
    values (v_af, 'Kranablad', 1, 'Natursteinplatten mit Kran abladen.', false) returning id into v_opt;
  insert into ressourcenzeile (option_id, kategorie, artikel_id, menge_ausdruck, menge_wie_staffelgruppe_id, reihenfolge)
    values (v_opt, 'logistik', v_art, '{"lit": 0}', v_sg, 1);
end $$;
commit;
