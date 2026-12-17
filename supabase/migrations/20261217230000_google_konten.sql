-- Gratis-Google-Konten für Mitarbeitende (Cloud Identity Free), 2026-12-17
-- google_verbindung_admin: Erlaubnis für die Nutzerverwaltung von Google, EINE Zeile, nur serverseitig (keine Policy).
create table if not exists google_verbindung_admin (
  id boolean primary key default true check (id),
  benutzer_id uuid references benutzer(id) on delete set null,
  refresh_token text not null,
  email text,
  aktualisiert_am timestamptz not null default now()
);
alter table google_verbindung_admin enable row level security;
revoke all on google_verbindung_admin from anon, authenticated;

-- benutzer_google: welche Person ihr Passwort bei Google hat. Schreiben nur über die Edge Functions.
create table if not exists benutzer_google (
  benutzer_id uuid primary key references benutzer(id) on delete cascade,
  google_id text not null unique,
  email text not null,
  erstellt_am timestamptz not null default now(),
  passwort_am timestamptz
);
alter table benutzer_google enable row level security;
revoke all on benutzer_google from anon, authenticated;
grant select on benutzer_google to authenticated;
drop policy if exists benutzer_google_lesen on benutzer_google;
create policy benutzer_google_lesen on benutzer_google for select to authenticated
  using (exists (select 1 from benutzer b where b.id = (select auth.uid()) and b.rolle in ('admin','buero_team') and b.aktiv is not false));
