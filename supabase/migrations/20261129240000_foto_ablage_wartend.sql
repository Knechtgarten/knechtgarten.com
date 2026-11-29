-- Fotos ohne Kundenordner: liegen im Warteordner (wartend = true), bis ein Ordner verknüpft ist (2026-11-29)
alter table foto_ablage add column if not exists wartend boolean not null default false; create index if not exists foto_ablage_wartend on foto_ablage (kunde_id) where wartend; notify pgrst, 'reload schema';
