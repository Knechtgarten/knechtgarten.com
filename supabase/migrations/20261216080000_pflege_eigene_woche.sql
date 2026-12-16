-- Pflege (2026-12-16): «Schloss» – einzelne Standardwoche beim Kunden mit eigenen Werten.
-- Schlüssel = Standardwoche, z. B. {"38": {"kw": 37, "titel": "Wiese mähen + Äpfel auflesen", "dauer_min": 180,
--   "erfahrung_personen": 2, "plan_wert": "0.5", "allein": false, "notiz": "…"}}. Gelesen über app/kg-pflege.js.
alter table public.pflege_kunde_arbeit add column if not exists woche_abw jsonb not null default '{}'::jsonb;
comment on column public.pflege_kunde_arbeit.woche_abw is 'Eigene Werte pro Standardwoche (Schloss in der Pflegekarte), Schlüssel = Standardwoche';
