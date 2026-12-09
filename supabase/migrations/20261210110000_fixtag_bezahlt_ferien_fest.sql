-- 2026-12-10: Fixtage (Schule, Kurs, Bezahlt frei) zählen nur vom Handy; im Planer nur Planung (vorher doppelt gezählt).
alter table public.zeit_tag drop constraint if exists zeit_tag_fix_check;
alter table public.zeit_tag add constraint zeit_tag_fix_check check (fix in ('schule', 'kurs', 'ausflug', 'bezahlt'));
update public.planer_absenz_typ set zeit_wirkung = 'fix' where name = 'Bezahlt frei';
-- Ferien fest pro Anstellungszeile (statt automatisch): 5 Wochen, ab dem 50. Geburtstag 6
update public.zeit_anstellung a set ferien_wochen = case when b.geburtsdatum is not null and a.ab >= (b.geburtsdatum + interval '50 years')::date then 6 else 5 end
from public.benutzer b where b.id = a.benutzer_id and a.ferien_wochen is null and a.lohnart = 'monat';
-- wer seit dem Eintrag 50 geworden ist oder es im nächsten Jahr wird: eigene Zeile ab dem Geburtstag mit 6 Wochen
insert into public.zeit_anstellung (benutzer_id, ab, lohnart, pensum, min_mo, min_di, min_mi, min_do, min_fr, min_sa, ferien_wochen, notiz)
select a.benutzer_id, (b.geburtsdatum + interval '50 years')::date, a.lohnart, a.pensum, a.min_mo, a.min_di, a.min_mi, a.min_do, a.min_fr, a.min_sa, 6, '50. Geburtstag: 6 Wochen Ferien'
from public.zeit_anstellung a join public.benutzer b on b.id = a.benutzer_id
where a.lohnart = 'monat' and a.ferien_wochen = 5 and b.geburtsdatum is not null
  and (b.geburtsdatum + interval '50 years')::date > a.ab and (b.geburtsdatum + interval '50 years')::date <= current_date + 365
  and not exists (select 1 from public.zeit_anstellung x where x.benutzer_id = a.benutzer_id and x.ab > a.ab);
select (select count(*) from public.zeit_anstellung where ferien_wochen = 6) sechs, (select count(*) from public.zeit_anstellung) total;
