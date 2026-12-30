-- Notiz am Kontakt (Kachel «Adresse & Kontakt»), nur im Knecht-Tool, geht nicht zu Easybill
alter table public.kunde add column if not exists notiz text;
