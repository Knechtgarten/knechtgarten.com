-- Magazin: Priorität wie bei den Pendenzen (1 = Hoch rötlich, 2 = Mittel gelb), 2026-12-01
alter table planer_magazin add column if not exists prio smallint null check (prio in (1, 2));
