-- Pflegekarte (2026-12-02): verbundene Adressen (Stammkontakt / angehängte Kontakte) im selben Pflegeplan zeigen
alter table public.pflege_kunde add column if not exists verbunden_anzeigen boolean not null default false;
comment on column public.pflege_kunde.verbunden_anzeigen is 'Pflegekarte zeigt auch die Orte der verbundenen Pflegekunden (kunde_beziehung art=stamm)';
