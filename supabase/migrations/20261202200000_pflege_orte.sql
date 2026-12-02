-- Pflegekarte: welche Orte im Pflegeplan sind (2026-12-02), gilt für alle (vorher pro Gerät im Browser).
-- Schlüssel '<kunde_id>|<objekt_id oder leer>' -> true/false. Fehlt ein Schlüssel, gilt der Standard:
-- eigene Hauptadresse und eigene Objekte an, angehängte Kontakte (und deren Objekte) aus.
-- Ersetzt pflege_kunde.verbunden_anzeigen (bleibt vorerst stehen, wird nicht mehr gelesen).
alter table public.pflege_kunde add column if not exists orte jsonb not null default '{}'::jsonb;
