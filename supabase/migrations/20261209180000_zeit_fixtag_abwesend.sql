-- Zeiterfassung (2026-12-09): Fixtag (Schule/Kurs/Ausflug = fix 8:24 bzw. halber Tag 4:12) und «Abwesend» (mit Grund in notiz)
--  * zeit_tag: beginn/ende dürfen leer sein (ganzer Fixtag, Abwesend); fix + fix_anteil; abwesend
--  * planer_absenz_typ.zeit_wirkung neu 'fix' (Schule, Kurs: Gutschrift = Tagesdurchschnitt, nicht Tagessoll)
--  * Planer Intern-Typen: «Werkhof» und «Kurs» weg (Kurs nur noch als Absenz, immer bezahlt)

alter table zeit_tag alter column beginn drop not null;
alter table zeit_tag alter column ende drop not null;
alter table zeit_tag add column if not exists fix text check (fix in ('schule', 'kurs', 'ausflug'));
alter table zeit_tag add column if not exists fix_anteil numeric(3,2) not null default 0 check (fix_anteil in (0, 0.5, 1));
alter table zeit_tag add column if not exists abwesend boolean not null default false;
alter table zeit_tag drop constraint if exists zeit_tag_inhalt;
alter table zeit_tag add constraint zeit_tag_inhalt check (
  (beginn is null) = (ende is null)
  and (fix is null) = (fix_anteil = 0)
  and (abwesend or beginn is not null or fix is not null)
  and not (abwesend and (beginn is not null or fix is not null)));

alter table planer_absenz_typ drop constraint if exists planer_absenz_typ_zeit_wirkung_check;
alter table planer_absenz_typ add constraint planer_absenz_typ_zeit_wirkung_check
  check (zeit_wirkung in ('ferien', 'bezahlt', 'fix', 'kompensation', 'unbezahlt'));
update planer_absenz_typ set zeit_wirkung = 'fix' where name in ('Schule', 'Kurs');

delete from planer_intern_typ t where t.name in ('Werkhof', 'Kurs')
  and not exists (select 1 from planer_einsatz e where e.intern_typ_id = t.id);
