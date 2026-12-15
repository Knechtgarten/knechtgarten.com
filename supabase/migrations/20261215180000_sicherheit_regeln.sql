-- Regeln & Merkblätter (2026-12-15): Liste in app_einstellung «sicherheit_regeln» (JSON: [{titel, text, datei, link}]),
-- PDFs im Speicher «arbeitssicherheit» unter regeln/. Lesen: alle Angemeldeten (Handy › Sicherheit). Schreiben: Büro/Admin.
drop policy if exists app_einstellung_regeln_buero on public.app_einstellung;
create policy app_einstellung_regeln_buero on public.app_einstellung for all to authenticated
  using (schluessel = 'sicherheit_regeln' and ist_buero_oder_admin()) with check (schluessel = 'sicherheit_regeln' and ist_buero_oder_admin());
drop policy if exists as_regeln_lesen on storage.objects;
create policy as_regeln_lesen on storage.objects for select to authenticated
  using (bucket_id = 'arbeitssicherheit' and (storage.foldername(name))[1] = 'regeln');
