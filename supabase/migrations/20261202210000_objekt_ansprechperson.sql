-- Objekt-Fenster in Kontakte (2026-12-02): Ansprechperson vor Ort (z. B. Hauswart) pro Objekt
alter table public.kunde_objekt add column if not exists kontakt_name text, add column if not exists kontakt_tel text;
