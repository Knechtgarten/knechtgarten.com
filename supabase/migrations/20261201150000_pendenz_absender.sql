-- Mail-Pendenzen: Absender direkt an der Pendenz (Anzeige in der Liste «Mails»), 2026-12-01
alter table pendenz add column if not exists absender text null;
update pendenz p set absender = m.von
from pendenz_mail m
where m.pendenz_id = p.id and m.von is not null and m.von <> '' and p.absender is null;
