-- Stammdaten und Nebentabellen: lesen alle Angemeldeten, ändern nur wer das Recht dazu hat (2026-12-17)
do $$
declare r record; p record;
begin
  for r in select * from (values
    ('artikelgruppe',        $q$recht_wert('offerten','artikel','bearbeiten') <> 'K'$q$),
    ('artikel_preis_verlauf',$q$recht_wert('offerten','artikel','bearbeiten') <> 'K'$q$),
    ('einheit',              $q$recht_wert('offerten','artikel','bearbeiten') <> 'K' or recht_wert('offerten','vorlagen','bearbeiten') <> 'K'$q$),
    ('mwst_satz',            $q$ist_buero_oder_admin()$q$),
    ('deponie_distanz',      $q$recht_wert('offerten','vorlagen','bearbeiten') <> 'K'$q$),
    ('easy_vorlage',         $q$recht_wert('offerten','vorlagen','bearbeiten') <> 'K'$q$),
    ('easy_vorlage_zeile',   $q$recht_wert('offerten','vorlagen','bearbeiten') <> 'K'$q$),
    ('projekt',              $q$ist_buero_oder_admin()$q$),
    ('projekt_einstellung',  $q$ist_buero_oder_admin()$q$),
    ('projekt_material_nie', $q$ist_buero_oder_admin()$q$),
    ('kunde_ordner',         $q$kunde_darf_bearbeiten()$q$),
    ('kunde_bereich',        $q$kunde_darf_bearbeiten() or recht_wert('offerten','offerten','erstellen') = 'J'$q$),
    ('wissen_datei',         $q$recht_darf('wissen','eintraege','bearbeiten')$q$),
    ('wissen_notiz',         $q$recht_darf('wissen','eintraege','bearbeiten')$q$),
    ('wissen_kontakt',       $q$recht_darf('wissen','eintraege','bearbeiten')$q$),
    ('pflege_kunde_arbeit_alt', $q$recht_darf('pflege','kunden','bearbeiten')$q$),
    ('planer_auftrag',       $q$ist_buero_oder_admin()$q$),
    ('planer_vorschlag_notiz', $q$ist_buero_oder_admin() or recht_darf('plan','einsaetze','bearbeiten')$q$),
    ('planer_markierung',    $q$ist_buero_oder_admin() or recht_darf('plan','einsaetze','bearbeiten')$q$),
    ('planer_sperre',        $q$ist_buero_oder_admin() or recht_darf('plan','einsaetze','bearbeiten')$q$),
    ('offerte_ki_verlauf',   $q$exists (select 1 from offerte o where o.id = offerte_id and recht_ok('offerten','offerten','bearbeiten',o.erstellt_von))$q$),
    ('offerte_eigene_position_material', $q$exists (select 1 from offerte_eigene_position x join offerte o on o.id = x.offerte_id where x.id = eigene_position_id and recht_ok('offerten','offerten','bearbeiten',o.erstellt_von))$q$),
    ('offerte_eigene_teilschritt_zeile', $q$exists (select 1 from offerte_eigener_teilschritt x join offerte o on o.id = x.offerte_id where x.id = eigener_teilschritt_id and recht_ok('offerten','offerten','bearbeiten',o.erstellt_von))$q$),
    ('offerte_tabelle_wert', $q$exists (select 1 from offerte_tabelle_zeile x join offerte o on o.id = x.offerte_id where x.id = zeile_id and recht_ok('offerten','offerten','bearbeiten',o.erstellt_von))$q$)
  ) v(t, bed) loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = r.t loop
      execute format('drop policy %I on public.%I', p.policyname, r.t);
    end loop;
    execute format('create policy %I on public.%I for select using (ist_eingeloggter_benutzer())', r.t || '_lesen', r.t);
    execute format('create policy %I on public.%I for all using (%s) with check (%s)', r.t || '_schreiben', r.t, r.bed, r.bed);
  end loop;
end $$;
