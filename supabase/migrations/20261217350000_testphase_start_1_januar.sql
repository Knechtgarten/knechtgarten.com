-- Wunsch Stefan 2026-12-17: die Berechnung (Saldo, Ferien) startet für ALLE am 1.1.2027, auch wenn draussen erst ab 11.1. richtig erfasst wird.
-- Einstellung «testphase»: berechnung_ab = Start des Zeitkontos für alle · ende = bis dahin erfasste Tage draussen werden gelöscht · start = Ausnahmen pro Person (Einträge ab diesem Tag bleiben)
update public.app_einstellung set wert = ((wert::jsonb - 'start_buero') || '{"berechnung_ab":"2027-01-01"}')::text where schluessel = 'testphase';

create or replace function public.testphase_abschliessen() returns text language plpgsql security definer set search_path to 'public' as $$
declare t jsonb; b record; ab date; behalten date; buero boolean; nz int := 0; nr int; n int;
begin
  if now() < coalesce(testphase_ende(), 'infinity') then return 'Testphase läuft noch'; end if;
  select wert::jsonb into t from app_einstellung where schluessel = 'testphase';
  if t ? 'erledigt' then return 'schon erledigt'; end if;
  ab := (t->>'berechnung_ab')::date;
  alter table zeit_tag disable trigger zeit_tag_sperre;
  alter table zeit_tag disable trigger zeit_tag_monat_fest;
  for b in select id, rolle, zeit_start, eintritt from benutzer loop
    buero := coalesce(b.rolle in ('admin', 'buero_team'), false);
    if buero then   -- Büro arbeitet schon richtig: nichts löschen, einen selber gesetzten Start lassen
      if b.zeit_start is null and coalesce(b.eintritt, date '2000-01-01') < ab and not exists (select 1 from zeit_visum v where v.benutzer_id = b.id) then
        update benutzer set zeit_start = ab where id = b.id; end if;
      continue;
    end if;
    behalten := coalesce((t->'start'->>(b.id::text))::date, (t->>'ende')::date);
    delete from zeit_visum where benutzer_id = b.id and monat < date '2027-01-01';
    delete from zeit_monat where benutzer_id = b.id and monat < date '2027-01-01';
    delete from zeit_tag where benutzer_id = b.id and tag < behalten; get diagnostics n = row_count; nz := nz + n;
    if coalesce(b.zeit_start, b.eintritt, date '2000-01-01') < ab then update benutzer set zeit_start = ab where id = b.id; end if;
  end loop;
  alter table zeit_tag enable trigger zeit_tag_sperre;
  alter table zeit_tag enable trigger zeit_tag_monat_fest;
  delete from planer_ressource_einsatz where probe; get diagnostics nr = row_count;
  update app_einstellung set wert = (t || jsonb_build_object('erledigt', now(), 'zeit', nz, 'reservationen', nr))::text, aktualisiert_am = now() where schluessel = 'testphase';
  return format('%s Zeiteinträge, %s Reservationen gelöscht', nz, nr);
end $$;
revoke execute on function public.testphase_abschliessen() from public, anon, authenticated;
