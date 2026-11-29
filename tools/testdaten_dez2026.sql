-- Testdaten 30.11.–11.12.2026 zum Durchklicken (GL-Besprechung): Einsätze, Büro-Notizen, Tages-Hinweise, eigene Pendenzen, Infos an Mitarbeitende.
-- Jede erzeugte Zeile steht in der Tabelle «testdaten» (tabelle, id). Löschen: tools/testdaten_dez2026_loeschen.sql
-- Pendenzen-Boards der Mitarbeitenden bleiben (sind Grundausstattung, nicht Testdaten).
begin;
create table if not exists testdaten (tabelle text not null, id uuid not null, erstellt timestamptz not null default now());
alter table testdaten enable row level security;

-- Pendenzen-Board (wie kg-pendenz.js) für alle Mitarbeitenden mit benutzer, die noch keins haben
do $$ declare b record; nb uuid; begin
  for b in select distinct pp.benutzer_id from planer_person pp join benutzer u on u.id = pp.benutzer_id
           where pp.aktiv and not pp.ist_ablage and u.rolle is not null and u.recht_gruppe_id in (select id from recht_gruppe where name in ('Vorarbeiter Bau','Vorarbeiter Pflege','Hilfsarbeitende','Poolservice','Temporär','Schnupper'))
             and not exists (select 1 from pendenz_board x where x.typ = 'person' and x.besitzer_id = pp.benutzer_id) loop
    insert into pendenz_board (name, typ, besitzer_id) values ('Mein Board', 'person', b.benutzer_id) returning id into nb;
    insert into pendenz_liste (board_id, zeit, titel, bereich, x, y) values (nb, 1, 'Heute', 'zeit', 20, 20), (nb, 2, 'Diese Woche', 'zeit', 20, 140), (nb, 3, 'Dieser Monat', 'zeit', 20, 260);
    insert into pendenz_liste (board_id, art_id, titel, bereich, x, y) values (nb, 'team', 'Team-box', 'team', 20, 20), (nb, 'sammel', 'App-Box', 'team', 20, 150), (nb, 'notizen', 'Daten / Dauernde Notizen', 'team', 20, 280);
  end loop; end $$;

-- Einsatz anlegen: halb = 'ganz' | 'vm' | 'nm' (Zeiten wie im Planer: Tag 05:00–17:00 UTC, Mittag 11:00 UTC)
create or replace function pg_temp.e(p uuid, k uuid, von date, bis date, halb text, notiz text, pl uuid, art text default 'baustelle', mit uuid default null) returns uuid language plpgsql as $f$
declare i uuid; begin
  insert into planer_einsatz (person_id, art, beginn, ende, kunde_id, notiz, projektleiter_id, abgemacht, mit_person_id)
  values (p, art, (von::text || case when halb = 'nm' then ' 11:00+00' else ' 05:00+00' end)::timestamptz,
                  (bis::text || case when halb = 'vm' then ' 11:00+00' else ' 17:00+00' end)::timestamptz, k, notiz, pl, true, mit) returning id into i;
  insert into testdaten (tabelle, id) values ('planer_einsatz', i); return i; end $f$;
create or replace function pg_temp.h(e uuid, tag date, txt text) returns void language plpgsql as $f$
declare i uuid; begin insert into planer_einsatz_info (einsatz_id, tag, text, erstellt_von) values (e, tag, txt, '59840bbb-c123-4d85-9b75-0c171a35ec9f') returning id into i;
  insert into testdaten (tabelle, id) values ('planer_einsatz_info', i); end $f$;
create or replace function pg_temp.pz(ben uuid, titel text, notiz text, e uuid, tag date) returns void language plpgsql as $f$
declare l uuid; i uuid; begin
  select pl.id into l from pendenz_liste pl join pendenz_board pb on pb.id = pl.board_id where pb.typ = 'person' and pb.besitzer_id = ben and pl.art_id = 'team' limit 1;
  if l is null then return; end if;
  insert into pendenz (liste_id, titel, notiz, zeit, zeit_sortierung, sortierung, erstellt_von, herkunft, planer_einsatz_id, datum)
  values (l, titel, notiz, 1, extract(epoch from now()), extract(epoch from now()), ben, 'handy', e, tag) returning id into i;
  insert into testdaten (tabelle, id) values ('pendenz', i); end $f$;

do $$ declare
  jas uuid := '5a047b4d-5b94-4bee-9be7-e8df03de39ae'; dom uuid := '7d9c150c-7e75-492f-b9d3-c98046f9b7a3'; tim uuid := '3666d0f4-072c-40f1-91b3-f01d88a58f71';
  kai uuid := '2dc0c07f-808c-40dd-8855-3728a6634f1a'; fab uuid := '7958a524-8d65-4ce1-92ae-33119c7122bf'; cor uuid := 'f0fd6735-198f-4acb-9b38-3722c3cf4dc0';
  sel uuid := 'b2bd722d-9251-4d58-9b6f-38c7b5a2b264'; sam uuid := '3bf63074-0b77-4b3c-9150-c8c769b95458'; ani uuid := '6e1b34eb-fc9b-469c-8290-b717d2c474b3';
  stf uuid := '7a0e1497-fa05-47ac-bbd3-eeb06612c662'; rem uuid := '935b6c7f-a1f2-4bac-9060-54578b239fb0'; san uuid := '5e732de7-e932-4c91-b221-aaaecced90c9';
  rap uuid := 'e90b300b-8741-4e6d-baa4-f24920f13805'; dia uuid := 'bb5d9bae-3ae5-4dd7-a1c9-7e1e927a4497'; gon uuid := 'cb9a3eff-5af9-4c01-ac98-0fff574059ab';
  tam uuid := '907e1200-178a-406a-b82c-06f23efd1329'; tib uuid := 'a3f0d61e-d0cc-47d0-8472-ea6e436ba5b3'; nic uuid := 'd75c5bdb-138f-44b5-8216-d58e2e958ddb';
  mar uuid := 'e3ea4b1c-4a4d-4cc5-a50e-540f14a54c85'; rob uuid := 'd98590d9-5452-4bf1-a43f-e7321f68cb44';
  benu uuid := '77831873-ebe1-41fb-a044-20f081652878'; fabo uuid := 'b3c3bb7c-8640-4728-ae90-3d7ca4a0c116'; pas uuid := '0ce688f9-2f03-4721-b716-a0a073096f8f'; ste uuid := '3e1b83cb-547d-47b3-b1d8-0605126a978c';
  tsch uuid := '0ec1da1b-3007-4ed4-8fa3-ecfa58f441bf'; will uuid := '10edafb2-31b3-45ee-83e4-d1e1d3cac164'; dum uuid := '291ee18c-b0e4-4f8a-9dc6-153f6395bbb8';
  steu uuid := '2a6cc93f-2624-499e-8566-351b58850828'; schop uuid := '2e80e8c3-91fd-4675-a5a2-7a4fb37c0bdb'; hub uuid := '3575c08b-ea76-48a1-a73d-e2cf1b95f307';
  mols uuid := '36ca8430-d0af-4aa9-8235-f59a908e65c4'; ara uuid := '42104c44-85ad-487f-8ef1-029e14fdab1c'; rue uuid := '43c29c76-9bc9-43ff-936a-fe081b94c6e9';
  weh uuid := '48c26a3e-f695-40cc-962e-c13336a512f2'; kunz uuid := '4c71fb71-6c90-4dff-bffd-7729404f18db'; fru uuid := '517ff4c9-0d60-435e-98c3-448187d46959';
  gyg uuid := '60c5495e-597d-4e86-943d-c1058558fb01'; terp uuid := '61d0ac8f-fc87-4ce0-821d-03863a429f64'; kreb uuid := '6acb66c7-02f8-42a8-bf09-13e958c5b42a';
  strb uuid := '6ae63aba-737f-4525-8646-996b9ea74135'; buhl uuid := '6ec9a1c2-60db-4bbe-8fa4-4c7f879abf56'; brig uuid := '7745cbfa-81fa-469b-a99e-79f7a1075c55';
  balm uuid := '86430efe-5e66-4207-8126-e181e95a3c94'; ruch uuid := '87f1a6fb-9302-4630-abb2-15e7409bb48b';
  e_hub uuid; e_steu uuid; e_dum uuid; e_mols uuid; e_tsch uuid; e_balmt uuid; e_kreb uuid; e_balmc uuid; e_wehc uuid; e_fru uuid; i uuid;
begin
  -- Vorarbeiter Bau
  e_hub := pg_temp.e(jas, hub, '2026-11-30', '2026-12-04', 'ganz', 'Zufahrt über den Schönmattweg, Material liegt beim Garagenplatz. Schlüssel Gartenhaus im Milchkasten.', benu);
  e_steu := pg_temp.e(jas, steu, '2026-12-07', '2026-12-11', 'ganz', 'Natursteinmauer entlang Waldeggstrasse. Steine werden am Montag geliefert.', fabo);
  e_dum := pg_temp.e(dom, dum, '2026-11-30', '2026-12-02', 'ganz', 'Sitzplatz Granitplatten, Fugen mit Splitt.', benu);
  perform pg_temp.e(dom, brig, '2026-12-03', '2026-12-04', 'ganz', null, pas);
  e_mols := pg_temp.e(dom, mols, '2026-12-07', '2026-12-11', 'ganz', 'Fundament Gartenmauer. Kunde ist tagsüber nicht zu Hause.', fabo);
  e_tsch := pg_temp.e(tim, tsch, '2026-11-30', '2026-12-04', 'ganz', 'Bepflanzung Böschung, Pflanzen stehen beim Eingang bereit.', ste);
  e_balmt := pg_temp.e(tim, balm, '2026-12-07', '2026-12-09', 'ganz', 'Rückbau alte Gartentreppe.', benu);
  perform pg_temp.e(tim, kunz, '2026-12-10', '2026-12-11', 'ganz', null, benu);
  e_kreb := pg_temp.e(kai, kreb, '2026-11-30', '2026-12-11', 'ganz', 'Neubau Garten mit Sitzplatz und Rasen. Bauwagen steht auf dem Vorplatz.', fabo);
  perform pg_temp.e(fab, fru, '2026-11-30', '2026-12-03', 'ganz', 'Ufermauer Seeseite – nur bei ruhigem Wetter arbeiten.', pas);
  perform pg_temp.e(fab, weh, '2026-12-04', '2026-12-04', 'ganz', null, pas);
  perform pg_temp.e(fab, strb, '2026-12-07', '2026-12-11', 'ganz', 'Hangsicherung mit Blocksteinen.', pas);
  -- Mithilfe (Lehrlinge, Hilfsarbeitende, Schnupper)
  perform pg_temp.e(stf, null, '2026-11-30', '2026-12-04', 'ganz', null, null, 'hilfe', jas);
  perform pg_temp.e(stf, null, '2026-12-07', '2026-12-11', 'ganz', null, null, 'hilfe', kai);
  perform pg_temp.e(rem, null, '2026-11-30', '2026-12-04', 'ganz', null, null, 'hilfe', dom);
  perform pg_temp.e(rem, null, '2026-12-07', '2026-12-11', 'ganz', null, null, 'hilfe', tim);
  perform pg_temp.e(san, null, '2026-11-30', '2026-12-04', 'ganz', null, null, 'hilfe', tim);
  perform pg_temp.e(san, null, '2026-12-07', '2026-12-11', 'ganz', null, null, 'hilfe', jas);
  perform pg_temp.e(rap, null, '2026-11-30', '2026-12-04', 'ganz', null, null, 'hilfe', kai);
  perform pg_temp.e(dia, null, '2026-11-30', '2026-12-11', 'ganz', null, null, 'hilfe', fab);
  perform pg_temp.e(gon, null, '2026-12-01', '2026-12-03', 'ganz', null, null, 'hilfe', cor);
  perform pg_temp.e(tam, null, '2026-12-07', '2026-12-11', 'ganz', null, null, 'hilfe', dom);
  perform pg_temp.e(tib, null, '2026-11-30', '2026-12-01', 'ganz', null, null, 'hilfe', sel);
  perform pg_temp.e(nic, null, '2026-12-07', '2026-12-09', 'ganz', null, null, 'hilfe', sam);
  perform pg_temp.e(rob, null, '2026-12-02', '2026-12-03', 'ganz', null, null, 'hilfe', jas);
  -- Gartenpflege: mehrere Kunden pro Tag
  perform pg_temp.e(cor, will, '2026-11-30', '2026-11-30', 'vm', 'Laub auf Rasen und Weg, Container steht hinter der Garage.', ste);
  e_wehc := pg_temp.e(cor, weh, '2026-11-30', '2026-11-30', 'nm', 'Hund im Garten – Gartentor immer schliessen.', ste);
  perform pg_temp.e(cor, buhl, '2026-12-01', '2026-12-01', 'vm', null, ste);
  perform pg_temp.e(cor, kunz, '2026-12-01', '2026-12-01', 'nm', null, ste);
  e_balmc := pg_temp.e(cor, balm, '2026-12-02', '2026-12-02', 'ganz', 'Winterschnitt Obstbäume und Rosen.', ste);
  perform pg_temp.e(cor, strb, '2026-12-03', '2026-12-03', 'vm', null, ste);
  e_fru := pg_temp.e(cor, fru, '2026-12-03', '2026-12-03', 'nm', 'Wasser im Gartenhaus abstellen (Winter).', ste);
  perform pg_temp.e(cor, brig, '2026-12-07', '2026-12-07', 'vm', null, ste);
  perform pg_temp.e(cor, will, '2026-12-07', '2026-12-07', 'nm', null, ste);
  perform pg_temp.e(cor, rue, '2026-12-08', '2026-12-08', 'ganz', 'Hecke schneiden, Schnittgut mitnehmen.', ste);
  perform pg_temp.e(sel, gyg, '2026-11-30', '2026-11-30', 'vm', 'Firmengelände: Anmeldung am Empfang.', ste);
  perform pg_temp.e(sel, ruch, '2026-11-30', '2026-11-30', 'nm', null, ste);
  perform pg_temp.e(sel, schop, '2026-12-01', '2026-12-01', 'vm', null, ste);
  perform pg_temp.e(sel, mols, '2026-12-01', '2026-12-01', 'nm', null, ste);
  perform pg_temp.e(sel, ara, '2026-12-09', '2026-12-09', 'ganz', 'Areal ARA: Sicherheitsweste tragen, beim Betriebswart melden.', ste);
  perform pg_temp.e(sel, kunz, '2026-12-10', '2026-12-10', 'vm', null, ste);
  perform pg_temp.e(sel, buhl, '2026-12-10', '2026-12-10', 'nm', null, ste);
  perform pg_temp.e(sam, will, '2026-12-02', '2026-12-02', 'vm', null, ste);
  perform pg_temp.e(sam, weh, '2026-12-02', '2026-12-02', 'nm', null, ste);
  perform pg_temp.e(sam, terp, '2026-12-07', '2026-12-07', 'ganz', 'Parkplatz nur im Hof, Bewohner informieren.', ste);
  perform pg_temp.e(sam, balm, '2026-12-08', '2026-12-08', 'vm', null, ste);
  perform pg_temp.e(sam, strb, '2026-12-08', '2026-12-08', 'nm', null, ste);
  perform pg_temp.e(sam, gyg, '2026-12-09', '2026-12-09', 'ganz', null, ste);
  perform pg_temp.e(ani, ruch, '2026-11-30', '2026-11-30', 'ganz', 'Hecke Marktgasse, Absperrung aufstellen.', ste);
  perform pg_temp.e(ani, weh, '2026-12-01', '2026-12-01', 'vm', null, ste);
  perform pg_temp.e(ani, brig, '2026-12-01', '2026-12-01', 'nm', null, ste);
  perform pg_temp.e(ani, schop, '2026-12-04', '2026-12-04', 'ganz', null, ste);
  perform pg_temp.e(ani, fru, '2026-12-11', '2026-12-11', 'vm', null, ste);
  perform pg_temp.e(ani, will, '2026-12-11', '2026-12-11', 'nm', null, ste);
  -- Poolservice
  perform pg_temp.e(mar, balm, '2026-12-01', '2026-12-01', 'vm', 'Pool winterfest machen, Abdeckung montieren.', benu);
  perform pg_temp.e(mar, fru, '2026-12-01', '2026-12-01', 'nm', null, benu);
  perform pg_temp.e(mar, rue, '2026-12-08', '2026-12-08', 'ganz', 'UVC-Lampe wechseln, Filter rückspülen.', benu);

  -- Tages-Hinweise (gelten nur an diesem Tag)
  perform pg_temp.h(e_hub, '2026-12-01', 'Bagger kommt um 07:00 – Zufahrt freihalten.');
  perform pg_temp.h(e_hub, '2026-12-03', 'Bauherr ab 10 Uhr vor Ort für Abnahme der Mauer.');
  perform pg_temp.h(e_kreb, '2026-12-07', 'Lieferung Platten ca. 09:00, Stapler mitnehmen.');
  perform pg_temp.h(e_balmc, '2026-12-02', 'Schnittgut mitnehmen – Kunde hat keinen Platz.');
  perform pg_temp.h(e_balmt, '2026-12-08', 'Kranwagen um 13:00.');
  perform pg_temp.h(e_mols, '2026-12-09', 'Betonpumpe um 07:30, Schalung vorher kontrollieren.');
  perform pg_temp.h(e_steu, '2026-12-07', 'Steinlieferung 07:00, Platz vor der Garage.');

  -- Eigene Pendenzen der Mitarbeitenden (Widget «Pendenzen»), teils an eine Baustelle gehängt
  perform pg_temp.pz('b46c5a7d-ff85-4389-b124-b55e448f1a6d', 'Morgen mitnehmen', '<ul><li>Pflasterkelle</li><li>Bleiwaage</li><li>Rüttelplatte</li></ul>', e_hub, '2026-12-01');
  perform pg_temp.pz('b46c5a7d-ff85-4389-b124-b55e448f1a6d', 'Neue Arbeitshandschuhe im Magazin holen', null, null, null);
  perform pg_temp.pz('54c66c81-2759-4c1c-a6dc-f542ef5a57b2', 'Krebs: Schlüssel', '<p>Nach Feierabend in den Briefkasten werfen.</p>', e_kreb, '2026-12-04');
  perform pg_temp.pz('eb86344f-5b9c-469b-aaff-e865e1f506c3', 'Balmer: Schnittgut-Anhänger reservieren', null, e_balmc, '2026-12-02');
  perform pg_temp.pz('eb86344f-5b9c-469b-aaff-e865e1f506c3', 'Hecke Wehrmann nachmessen', '<p>Länge und Höhe für die Offerte.</p>', e_wehc, '2026-11-30');
  perform pg_temp.pz('fad252ed-f2a8-44bc-a7e1-8f70fac7eadd', 'Gartenschere schleifen lassen', null, null, null);
  perform pg_temp.pz('3f01729c-e9a0-4204-8497-a2b09bca3d86', 'Mols: Schalungsbretter vom Werkhof holen', null, e_mols, '2026-12-09');
  perform pg_temp.pz('ada65e55-fecb-43bd-9a36-6c0e4a6ec744', 'Tschumi: Restmaterial zurück ins Magazin', '<ul><li>Pflanzsubstrat</li><li>Vlies</li></ul>', e_tsch, '2026-12-04');
  perform pg_temp.pz('d762233f-377b-433b-bb60-cd5bbe9bb5f0', 'Lernjournal Woche 49 schreiben', null, null, null);
  perform pg_temp.pz('3ba8b84c-58a5-404f-8a44-84b2a8b42ea2', 'Arbeitsschuhe Grösse 43 im Büro fragen', null, null, null);

  -- Infos an Mitarbeitende
  insert into mitarbeiter_info (titel, text, art, gruppen, personen, gueltig_von, gueltig_bis, erstellt_von)
    values ('TEST: Weihnachtsessen am Fr 18.12., 18 Uhr', 'Anmeldung bis 10.12. im Büro. Partner sind herzlich willkommen.', 'balken', null, null, '2026-11-30 23:00+00', '2026-12-01 23:00+00', '59840bbb-c123-4d85-9b75-0c171a35ec9f') returning id into i;
  insert into testdaten (tabelle, id) values ('mitarbeiter_info', i);
  insert into mitarbeiter_info (titel, text, art, gruppen, personen, gueltig_von, gueltig_bis, erstellt_von)
    values ('TEST: Glatteis am Morgen', 'Vor der Abfahrt Anhänger und Ladung sichern, langsam fahren.', 'popup', array['27599ec9-34db-4f8d-9531-fde66bc7981b','995d6c45-9d0b-4d11-86e5-b6f11921c3ba']::uuid[], null, '2026-12-01 23:00+00', '2026-12-02 23:00+00', '59840bbb-c123-4d85-9b75-0c171a35ec9f') returning id into i;
  insert into testdaten (tabelle, id) values ('mitarbeiter_info', i);
  insert into mitarbeiter_info (titel, text, art, gruppen, personen, gueltig_von, gueltig_bis, erstellt_von)
    values ('TEST: Neue Arbeitsjacken im Magazin', 'Bitte Grösse auf der Liste beim Eingang eintragen.', 'balken', array['4a5cc885-387d-4404-82e7-c45ba0f48ab6']::uuid[], null, '2026-12-06 23:00+00', '2026-12-07 23:00+00', '59840bbb-c123-4d85-9b75-0c171a35ec9f') returning id into i;
  insert into testdaten (tabelle, id) values ('mitarbeiter_info', i);
end $$;

commit;
select tabelle, count(*) from testdaten group by 1 order by 1;
