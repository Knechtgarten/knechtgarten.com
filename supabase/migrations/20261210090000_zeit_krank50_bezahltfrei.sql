-- Zeit vor dem Go-live (2026-12-10), Abgleich mit TimeRocket:
-- 1) Rahmen-Art Krank 50 % (wie Unfall 50 %)
alter table public.planer_sperre drop constraint if exists planer_sperre_art_check;
alter table public.planer_sperre add constraint planer_sperre_art_check check (art in ('klein', 'unfall50', 'krank50'));
-- 2) Absenz «Bezahlt frei» (Hochzeit, Geburt, Umzug, Vaterschaft … Grund in der Notiz): zählt wie Krank (Tagessoll)
insert into public.planer_absenz_typ (name, grauton, gestreift, sortierung, zeit_wirkung)
select 'Bezahlt frei', 2, true, 42, 'bezahlt' where not exists (select 1 from public.planer_absenz_typ where name = 'Bezahlt frei');
-- 3) Karenztage: für alle 2 (1. + 2. Krankheitstag wird nicht bezahlt)
insert into public.app_einstellung (schluessel, wert, aktualisiert_am)
values ('zeit', '{"wochenstunden":42,"arbeitstage":5,"ferien_wochen":5,"ferien_wochen_alt":6,"ferien_alter":50,"karenz_tage":2}', now())
on conflict (schluessel) do nothing;
