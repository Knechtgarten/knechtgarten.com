-- Eigene Notizen der Mitarbeitenden (Handy-Startseite, Widget «Notizen»), privat: nur die Person selbst sieht sie (2026-11-29)
-- text: erste Zeile = Titel, Zeilen mit «• » = Liste. Optional an eine Baustelle (Einsatz) und einen Tag gehängt → erscheint in «Mein Einsatz».
create table if not exists mitarbeiter_notiz (
  id uuid primary key default gen_random_uuid(),
  benutzer_id uuid not null default auth.uid() references benutzer(id) on delete cascade,
  text text not null,
  einsatz_id uuid references planer_einsatz(id) on delete set null,
  tag date,
  erstellt_am timestamptz not null default now(),
  geaendert_am timestamptz not null default now()
);
create index if not exists mitarbeiter_notiz_benutzer on mitarbeiter_notiz (benutzer_id, erstellt_am desc);
alter table mitarbeiter_notiz enable row level security;
drop policy if exists mitarbeiter_notiz_eigene on mitarbeiter_notiz;
create policy mitarbeiter_notiz_eigene on mitarbeiter_notiz for all to authenticated
  using (benutzer_id = auth.uid()) with check (benutzer_id = auth.uid());
grant select, insert, update, delete on mitarbeiter_notiz to authenticated;
notify pgrst, 'reload schema';
