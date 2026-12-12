-- Easy-Vorlagen: Rabatt pro Zeile, Schlusstext; Offerte: «Text unter dem Total» (Easybill-Feld text) (2026-12-12)
alter table public.easy_vorlage_zeile add column if not exists rabatt numeric, add column if not exists rabatt_art text;
alter table public.easy_vorlage add column if not exists schlusstext text;
alter table public.offerte add column if not exists schlusstext text;
-- Standardtext für alle Offerten ({Name} = Person, die die Offerte erstellt hat)
insert into public.app_einstellung (schluessel, wert, aktualisiert_am)
values ('offerte_schlusstext', E'Wir haben diese Offerte sehr gerne für Sie kalkuliert und ausgearbeitet. Wenn das Angebot Ihren Vorstellungen entspricht, freuen wir uns über Ihre Kontaktaufnahme.\n\nBei Fragen erreichen Sie uns unter 033 453 10 20 oder info@knechtgarten.ch.\n\nDie Offerte ist 3 Monate gültig.\n\nFreundliche Grüsse\n\n{Name}', now())
on conflict (schluessel) do nothing;
