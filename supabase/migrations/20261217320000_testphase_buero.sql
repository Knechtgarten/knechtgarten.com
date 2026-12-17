-- Testphase (Wunsch Stefan 2026-12-17): beim Büro/Admin wird nichts gelöscht. Das Zeitkonto startet dort am 4.1.2027, ausser es ist schon ein eigener Start gesetzt.
create or replace function public.testphase_abschliessen() returns text language plpgsql security definer set search_path to 'public' as $$
declare t jsonb; b record; s date; buero boolean; nz int := 0; nr int; n int;
begin
  if now() < coalesce(testphase_ende(), 'infinity') then return 'Testphase läuft noch'; end if;
  select wert::jsonb into t from app_einstellung where schluessel = 'testphase';
  if t ? 'erledigt' then return 'schon erledigt'; end if;
  alter table zeit_tag disable trigger zeit_tag_sperre;
  alter table zeit_tag disable trigger zeit_tag_monat_fest;
  for b in select id, rolle, zeit_start, eintritt from benutzer loop
    buero := coalesce(b.rolle in ('admin', 'buero_team'), false);
    s := coalesce((t->'start'->>(b.id::text))::date, case when buero then (t->>'start_buero')::date else (t->>'ende')::date end);
    if buero then
      if b.zeit_start is null and coalesce(b.eintritt, date '2000-01-01') < s and not exists (select 1 from zeit_visum v where v.benutzer_id = b.id) then
        update benutzer set zeit_start = s where id = b.id; end if;
      continue;
    end if;
    delete from zeit_visum where benutzer_id = b.id and monat < date '2027-01-01';
    delete from zeit_monat where benutzer_id = b.id and monat < date '2027-01-01';
    delete from zeit_tag where benutzer_id = b.id and tag < s; get diagnostics n = row_count; nz := nz + n;
    if coalesce(b.zeit_start, b.eintritt, date '2000-01-01') < s then update benutzer set zeit_start = s where id = b.id; end if;
  end loop;
  alter table zeit_tag enable trigger zeit_tag_sperre;
  alter table zeit_tag enable trigger zeit_tag_monat_fest;
  delete from planer_ressource_einsatz where probe; get diagnostics nr = row_count;
  update app_einstellung set wert = (t || jsonb_build_object('erledigt', now(), 'zeit', nz, 'reservationen', nr))::text, aktualisiert_am = now() where schluessel = 'testphase';
  return format('%s Zeiteinträge, %s Reservationen gelöscht', nz, nr);
end $$;
revoke execute on function public.testphase_abschliessen() from public, anon, authenticated;
