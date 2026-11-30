-- Einsatzplaner: Kategorie «Intern» (Magazin, Kurs, Werkhof, Sitzung …) wie die Absenztypen (2026-11-30)
-- Personenzeile: Rechtsklick › Intern › Typ = nur diese Person. Team-Zeile: Intern mit «Für wen» (alle / Gruppen / Personen).
-- Ein Intern-Eintrag ist ein Termin ohne Kunde (art = 'termin') mit intern_typ_id; mehrere Personen = gleiche intern_gruppe.
create table if not exists planer_intern_typ (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  farbe text not null default '#6E7F93',
  wagen boolean not null default false,          -- true = braucht einen Lieferwagen (sonst nie «Wagen fehlt»)
  sortierung int not null default 0,
  erstellt_am timestamptz not null default now()
);
alter table planer_intern_typ enable row level security;
drop policy if exists planer_intern_typ_lesen on planer_intern_typ;
create policy planer_intern_typ_lesen on planer_intern_typ for select to authenticated using (ist_eingeloggter_benutzer());
drop policy if exists planer_intern_typ_buero on planer_intern_typ;
create policy planer_intern_typ_buero on planer_intern_typ for all to authenticated using (ist_buero_oder_admin()) with check (ist_buero_oder_admin());
grant select, insert, update, delete on planer_intern_typ to authenticated;

insert into planer_intern_typ (name, farbe, sortierung)
select * from (values ('Magazin', '#94704F', 10), ('Kurs', '#3F9890', 20), ('Werkhof', '#6E4C35', 30), ('Sitzung', '#6E7F93', 40)) v(name, farbe, sortierung)
where not exists (select 1 from planer_intern_typ);

alter table planer_einsatz add column if not exists intern_typ_id uuid references planer_intern_typ(id) on delete set null;
alter table planer_einsatz add column if not exists intern_gruppe uuid;
create index if not exists planer_einsatz_intern_gruppe on planer_einsatz (intern_gruppe) where intern_gruppe is not null;
notify pgrst, 'reload schema';
select name, farbe from planer_intern_typ order by sortierung;
