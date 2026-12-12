-- Pendenzen (2026-12-12): persönliche Einstellung «Anzahl Pendenzen anzeigen» (Listenkopf + Gruppen)
alter table public.pendenz_benutzer add column if not exists anzahl boolean not null default false;
