-- Planer-Absenzen mit eigenem Titel auf die Absenzarten umstellen (Entscheid Stefan 2026-12-09); alter Titel bleibt als Notiz
--  Vorbereitungskurs BM → Frei, Rekrutenschule → Militär, Betriebsferien → Ferien, Abschlussprüfung → Schule
--  Neue Art «Unbezahlter Urlaub» (Soll fällt weg, kein Minus; Abzug passiert im Lohn)

insert into planer_absenz_typ (name, grauton, gestreift, sortierung, zeit_wirkung)
select 'Unbezahlter Urlaub', 4, true, 45, 'unbezahlt'
where not exists (select 1 from planer_absenz_typ where name = 'Unbezahlter Urlaub');

update planer_einsatz e set
  notiz = case when coalesce(trim(e.notiz), '') = '' then e.titel else e.titel || ' · ' || e.notiz end,
  titel = m.neu
from (values ('Vorbereitungskurs BM', 'Frei'), ('Rekrutenschule', 'Militär'), ('Betriebsferien', 'Ferien'), ('Abschlussprüfung', 'Schule')) as m(alt, neu)
where e.art = 'absenz' and e.titel = m.alt;
