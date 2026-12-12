-- Google-MCP-Umstellung (2026-12-12): eigene Verbindung für KI-Funktionen
-- (Dokumentensuche, KI-Offerte) über den OAuth-Client «KI-Agent (MCP)».
-- Refresh-Token nur serverseitig (RLS an, keine Policy = kein Browserzugriff).
create table if not exists google_verbindung_ki (
  benutzer_id uuid primary key references benutzer(id) on delete cascade,
  refresh_token text not null,
  scope text,
  email text,
  aktualisiert_am timestamptz not null default now()
);
alter table google_verbindung_ki enable row level security;
