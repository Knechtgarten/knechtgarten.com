-- Versand › Mailvorlagen (2026-12-15): Vorlage «Konto freigeschaltet» in app_einstellung «mail_konto_frei» (JSON: betreff, text).
-- Lesen: alle Angemeldeten (bestehende Policy). Schreiben: Büro/Admin.
drop policy if exists app_einstellung_mailkonto_buero on public.app_einstellung;
create policy app_einstellung_mailkonto_buero on public.app_einstellung for all to authenticated
  using (schluessel = 'mail_konto_frei' and ist_buero_oder_admin()) with check (schluessel = 'mail_konto_frei' and ist_buero_oder_admin());
