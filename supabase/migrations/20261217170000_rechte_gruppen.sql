-- Rechte der Gruppen nach Stefans Vorgabe (2026-12-17), dazu Vorrat und QR-Bestellung in der Datenbank schützen.
-- Vorheriger Stand: recht_eintrag_20261217 (zum Zurückholen).
create table if not exists recht_eintrag_20261217 as select * from recht_eintrag;
alter table recht_eintrag_20261217 enable row level security;

create or replace function pg_temp.setze(gruppen text[], t text, b text, a text, w text) returns void language sql as $$
  insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert, geaendert_am)
  select id, t, b, a, w, now() from recht_gruppe where schluessel = any(gruppen)
  on conflict (gruppe_id, tool_key, bereich_key, aktion) do update set wert = excluded.wert, geaendert_am = now();
$$;

-- Hilfsarbeitende: Offerten, Artikel, Kontakte ansehen, eigene Pendenzen, Anhänger reservieren
select pg_temp.setze('{hilf}', 'offerten', '_tool', 'sichtbar', 'J');
select pg_temp.setze('{hilf}', 'offerten', b, 'anzeigen', 'A') from unnest('{offerten,artikel,kunden,vorlagen}'::text[]) b;
select pg_temp.setze('{hilf}', 'pflege', 'kunden', 'anzeigen', 'A');
select pg_temp.setze('{hilf}', 'pend', '_tool', 'sichtbar', 'J');
select pg_temp.setze('{hilf}', 'pend', 'eigenes', a, 'E') from unnest('{anzeigen,bearbeiten,loeschen}'::text[]) a;
select pg_temp.setze('{hilf}', 'pend', 'eigenes', 'erstellen', 'J');
select pg_temp.setze('{hilf}', 'plan', 'reservieren', 'an', 'J');
select pg_temp.setze('{hilf}', 'plan', 'abwesenheit', a, 'K') from unnest('{bearbeiten,loeschen}'::text[]) a;
select pg_temp.setze('{hilf}', 'plan', 'abwesenheit', 'erstellen', 'N');

-- Vorarbeiter Bau: Kontakte nur ansehen
select pg_temp.setze('{va_bau}', 'offerten', 'kunden', 'bearbeiten', 'K');
select pg_temp.setze('{va_bau}', 'offerten', 'kunden', 'erstellen', 'N');

-- Pendenzen: nur eigene (kein Offerten-Board)
select pg_temp.setze('{va_bau,va_pflege}', 'pend', 'offerten', a, 'K') from unnest('{anzeigen,bearbeiten,loeschen}'::text[]) a;
select pg_temp.setze('{va_bau,va_pflege}', 'pend', 'offerten', 'erstellen', 'N');

-- Gartenpflege und Poolservice: eigene Linie + Vorrat der eigenen Planer-Gruppe
select pg_temp.setze('{va_pflege,pool}', 'plan', 'vorrat', 'bearbeiten', 'G');
select pg_temp.setze('{va_pflege}', 'plan', 'abwesenheit', a, 'E') from unnest('{bearbeiten,loeschen}'::text[]) a;
select pg_temp.setze('{va_pflege}', 'plan', 'abwesenheit', 'erstellen', 'J');

-- Nachschlagewerk und Werkzeuge: ausserhalb des Büros nur ansehen; Doku-Tools: Büro bearbeitet
select pg_temp.setze('{va_bau,va_pflege,pool,hilf}', 'wissen', 'service', 'erstellen', 'N');
select pg_temp.setze('{va_pflege}', 'werkzeuge', 'spritzmittel_pflegen', 'an', 'N');
select pg_temp.setze('{buero,buero_hr}', 'doku', 'vorlagen', 'an', 'J');

-- Temporäre: nur Planer (ansehen), Zeit und Sicherheit
select pg_temp.setze('{temp}', t, '_tool', 'sichtbar', 'N') from unnest('{doku,werkzeuge,offerten,pend,pflege,wissen,verw,mail,best}'::text[]) t;
update recht_gruppe set handy_widgets = '{einsatz,schnell}' where schluessel = 'temp';
update recht_gruppe set handy_widgets = '{einsatz,erfassen,schnell}' where schluessel = 'hilf';

-- QR-Bestellung: alle scannen, Büro und Poolservice verarbeiten weiter
select pg_temp.setze('{buero,buero_hr,va_bau,va_pflege,pool,hilf}', 'best', '_tool', 'sichtbar', 'J');
select pg_temp.setze('{buero,buero_hr,va_bau,va_pflege,pool,hilf}', 'best', 'bestellen', 'an', 'J');
select pg_temp.setze('{buero,buero_hr,pool}', 'best', 'verarbeiten', 'an', 'J');
select pg_temp.setze('{va_bau,va_pflege,hilf}', 'best', 'verarbeiten', 'an', 'N');

drop policy bestell_position_neu on bestell_position;
create policy bestell_position_neu on bestell_position for insert
  with check (recht_wert('best', 'bestellen', 'an') = 'J' and erstellt_von = auth.uid() and status = 'offen');
drop policy bestell_position_aendern on bestell_position;
create policy bestell_position_aendern on bestell_position for update
  using (recht_wert('best', 'verarbeiten', 'an') = 'J' or (erstellt_von = auth.uid() and status = 'offen'));
drop policy bestell_position_loeschen on bestell_position;
create policy bestell_position_loeschen on bestell_position for delete
  using (recht_wert('best', 'verarbeiten', 'an') = 'J' or (erstellt_von = auth.uid() and status = 'offen'));
drop policy bestell_anbindung_status on bestell_anbindung;
create policy bestell_anbindung_status on bestell_anbindung for update
  using (recht_wert('best', 'verarbeiten', 'an') = 'J');

-- Vorrat: lesen alle, schreiben nur Büro oder wer im Planer für diese Gruppe planen darf
create or replace function planer_darf_vorrat(p_bereich text) returns boolean
language plpgsql stable security definer set search_path to 'public' as $$
declare v text := recht_wert('plan', 'vorrat', 'bearbeiten'); e text := recht_wert('plan', 'einsaetze', 'bearbeiten');
begin
  if ist_buero_oder_admin() or v = 'A' or e = 'A' then return true; end if;
  if v not in ('E', 'G') and e not in ('E', 'G') then return false; end if;
  return exists (select 1 from planer_person p join planer_gruppe g on g.id = p.gruppe_id
    where p.benutzer_id = auth.uid() and p.aktiv and g.vorrat_bereich = coalesce(p_bereich, 'bau'));
end $$;
drop policy planer_vorrat_voll on planer_vorrat;
create policy planer_vorrat_lesen on planer_vorrat for select using (ist_eingeloggter_benutzer());
create policy planer_vorrat_schreiben on planer_vorrat for all
  using (planer_darf_vorrat(bereich)) with check (planer_darf_vorrat(bereich));

-- Pläne & Bewilligungen: Kachel auf der Startseite fürs Büro
insert into recht_eintrag (gruppe_id, tool_key, bereich_key, aktion, wert, geaendert_am)
select id, 'bew', '_tool', 'sichtbar', 'J', now() from recht_gruppe where schluessel in ('buero', 'buero_hr')
on conflict (gruppe_id, tool_key, bereich_key, aktion) do update set wert = excluded.wert;
