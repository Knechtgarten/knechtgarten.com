-- Pflege (2026-12-15): Anzahl Personen zum Erfahrungswert (Info, z. B. 0,75 Std. für 1 Person).
-- Standard pro Arbeit (pflege_arbeit), pro Kunde überschreibbar (null = Standard). Planung bleibt «allein».
alter table public.pflege_arbeit add column if not exists erfahrung_personen smallint not null default 1 check (erfahrung_personen between 1 and 9);
alter table public.pflege_kunde_arbeit add column if not exists erfahrung_personen smallint check (erfahrung_personen between 1 and 9);
