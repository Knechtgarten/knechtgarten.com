-- Planer-Rahmen (planer_sperre) bekommt eine Art: 'klein' = Res. Kleinaufträge (bisher), 'unfall50' = Unfall 50 % (2026-12-09).
-- Unfall 50 %: grauer Rahmen, Aufträge dürfen drüber geplant werden. Zeit: Gutschrift 50 % vom Tagessoll, zusammen mit Ist höchstens das Tagessoll.
alter table public.planer_sperre add column if not exists art text not null default 'klein';
alter table public.planer_sperre drop constraint if exists planer_sperre_art_check;
alter table public.planer_sperre add constraint planer_sperre_art_check check (art in ('klein', 'unfall50'));
