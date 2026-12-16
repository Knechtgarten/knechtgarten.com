-- Sperrung aufheben gilt 24 Stunden statt 3 Tage (Stefan 2026-12-16), echt und in der Testumgebung
alter table public.zeit_freigabe alter column gueltig_bis set default now() + interval '24 hours';
alter table test.zeit_freigabe alter column gueltig_bis set default test.jetzt() + interval '24 hours';
