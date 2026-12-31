-- Handy-Fotos: Kategorie (vorher / bau / fertig) auch in der Drive-Ablage merken, damit wartende Fotos später in den richtigen Ordner (20 / 21 / 22) kommen
alter table public.foto_ablage add column if not exists zeitpunkt text not null default 'bau' check (zeitpunkt in ('vorher','bau','fertig'));
