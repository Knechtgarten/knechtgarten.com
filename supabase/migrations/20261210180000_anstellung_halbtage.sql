-- 2026-12-10: Pensum-Tabelle in der Kachel – bei halben Tagen merken, ob Vormittag (v) oder Nachmittag (n) gearbeitet wird, z. B. {"min_mi":"v"}
alter table public.zeit_anstellung add column if not exists halbtage jsonb;
