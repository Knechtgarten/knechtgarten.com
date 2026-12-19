-- Bestellungen im Projekt (2026-12-19): Material-Punkte (projekt_punkt 'mat_bestellen') bekommen Lieferant und Bestelldatum.
alter table public.pendenz add column if not exists lieferant_id uuid references public.lieferant(id) on delete set null;
alter table public.pendenz add column if not exists bestellt_am timestamptz;
-- Mailvorlage «Bestellung»: Sie/Du + eigener Text pro Lieferant (Baumschule Däpp: Pflanzen-Format, Lieferung am Montag-Termin)
insert into public.app_einstellung (schluessel, wert) values ('bestellung_mail', '{"spezial":[{"lieferant_id":"7c6aa66d-0be2-406d-9a73-e967019c2077","du":true,"anrede":"Hallo zusammen","termin":"beim nächsten Montag-Termin","betreff":"Bestellung Pflanzen – Objekt {objekt}","text":"Gerne bestelle ich folgende Pflanzen. Lieferung bitte {termin}.\n\nKommission:\n- {kommission}\n\nPflanzen:\n{artikel}\n\nBesten Dank!"}]}')
on conflict (schluessel) do nothing;
