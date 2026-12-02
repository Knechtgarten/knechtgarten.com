-- Kontakte Etappe 3 (2026-12-02): Verbindungen
--   stamm:   kunde_von hängt am Stammkontakt kunde_zu (höchstens 1 pro Kontakt), korrespondenz = Post an den Stammkontakt
--   familie, nachfolger, mieter, architekt, gleich, andere: lose Verknüpfung mit Notiz (beidseitig angezeigt)

alter table public.kunde_beziehung drop constraint if exists kunde_beziehung_art_check;
alter table public.kunde_beziehung add constraint kunde_beziehung_art_check
  check (art in ('stamm','familie','gleich','nachfolger','verwaltung','mieter','architekt','andere'));
alter table public.kunde_beziehung add column if not exists korrespondenz boolean not null default false;
comment on column public.kunde_beziehung.korrespondenz is 'nur art=stamm: Korrespondenz geht an den Stammkontakt (Rechnung bleibt beim Kunden)';
create unique index if not exists kunde_beziehung_ein_stamm on public.kunde_beziehung (kunde_von) where art = 'stamm';
