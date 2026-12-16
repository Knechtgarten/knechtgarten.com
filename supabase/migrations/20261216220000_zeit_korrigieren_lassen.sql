-- «Korrigieren lassen» (Stefan 2026-12-16): Freigabe mit Notiz ans Büro-Gegenüber; Person korrigiert auf dem Handy und tippt «Erledigt». Echt und in der Testumgebung.
alter table public.zeit_freigabe add column if not exists notiz text, add column if not exists erledigt_am timestamptz;
alter table test.zeit_freigabe add column if not exists notiz text, add column if not exists erledigt_am timestamptz;
create or replace view public.test_zeit_freigabe with (security_invoker = true) as select * from test.zeit_freigabe;
create or replace function public.zeit_freigabe_erledigt(p_id uuid) returns void language sql security definer set search_path to 'public' as $$
  update zeit_freigabe set erledigt_am = now(), gueltig_bis = least(gueltig_bis, now()) where id = p_id and benutzer_id = auth.uid() and notiz is not null and erledigt_am is null $$;
create or replace function test.zeit_freigabe_erledigt(p_id uuid) returns void language sql security definer set search_path to 'test', 'public' as $$
  update zeit_freigabe set erledigt_am = test.jetzt(), gueltig_bis = least(gueltig_bis, test.jetzt()) where id = p_id and benutzer_id = test.uid() and notiz is not null and erledigt_am is null $$;
create or replace function public.test_zeit_freigabe_erledigt(p_id uuid) returns void language sql set search_path to 'test', 'public' as $$ select test.zeit_freigabe_erledigt(p_id) $$;
revoke all on function public.zeit_freigabe_erledigt(uuid), public.test_zeit_freigabe_erledigt(uuid), test.zeit_freigabe_erledigt(uuid) from public, anon;
grant execute on function public.zeit_freigabe_erledigt(uuid), public.test_zeit_freigabe_erledigt(uuid), test.zeit_freigabe_erledigt(uuid) to authenticated;
notify pgrst, 'reload schema';
