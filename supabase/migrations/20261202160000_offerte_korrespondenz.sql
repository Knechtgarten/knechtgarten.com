-- Pro Offerte wählen, ob das Angebot an den Stammkontakt (Korrespondenzadresse) geht (2026-12-02)
-- null = wie beim Stammkontakt eingestellt (kunde_beziehung.korrespondenz), true/false = für diese Offerte gewählt
alter table public.offerte add column if not exists korrespondenz_stamm boolean;
comment on column public.offerte.korrespondenz_stamm is 'null = Einstellung des Stammkontakts, true = Angebot an Stammkontakt (Betrifft-Zeile mit Kunde/Arbeitsort), false = an den Kunden';
