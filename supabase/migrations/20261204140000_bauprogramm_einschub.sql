-- Bauprogramm: Eintrag mitten in ein Feld einfügen (Stefan 2026-12-04)
--   in_feld = Feld, das unterbrochen wird; nach = nach wie vielen Arbeitstagen dieses Felds
alter table public.bauprogramm_block add column if not exists in_feld uuid;
alter table public.bauprogramm_block add column if not exists nach integer;
