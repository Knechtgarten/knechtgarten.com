-- Offerte › Notizen & Berechnungen: kleine Rechentabelle (Bezeichnung, Menge, Einheit, Faktor), Rechnen in den Feldern (2026-12-01)
alter table offerte add column if not exists rechentabelle jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
