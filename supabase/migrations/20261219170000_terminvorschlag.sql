-- Terminvorschlag im Projekt (2026-12-19): Punkt «Vorarbeitertermin › Termin vereinbart» merkt sich die vorgeschlagenen Termine.
-- { am: Zeitpunkt des Mail-Entwurfs, termine: ['2027-01-05T08:00', …] }
alter table public.pendenz add column if not exists termin_vorschlag jsonb;
