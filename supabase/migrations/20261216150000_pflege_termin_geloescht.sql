-- Pflege-Vorschlag im Planer geloescht (nur dieses Jahr) getrennt von «erledigt»,
-- damit die Pflegekarte geloeschte Termine zurueckholen kann (2026-12-16)
alter table pflege_einsatz_status add column if not exists geloescht boolean not null default false;

-- bisher geloeschte: im Planer von Hand geloescht, Woche liegt noch in der Zukunft
update pflege_einsatz_status set geloescht = true where jahr >= 2027 and erledigt_von is not null;

-- Planer aktualisiert sich sofort, wenn ein Termin zurueckgeholt wird
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pflege_einsatz_status') then
    alter publication supabase_realtime add table pflege_einsatz_status;
  end if;
end $$;
