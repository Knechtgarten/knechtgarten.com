-- Preisanfragen als Checklisten-Punkte einer Offerten-Pendenz (2026-12-18)
-- lieferant_id = an wen die Preisanfrage geht, angefragt_am = wann der Gmail-Entwurf erstellt wurde
alter table public.pendenz_punkt add column if not exists lieferant_id uuid references public.lieferant(id) on delete set null;
alter table public.pendenz_punkt add column if not exists angefragt_am timestamptz;
-- Vorgaben für neue Offerten (Mailvorlagen › Preisanfrage): Grütter und Baumschule Däpp
insert into public.app_einstellung (schluessel, wert, aktualisiert_am)
values ('preisanfrage_mail', '{"vorgabe":[{"lieferant_id":"0f486d0a-8fcd-43df-b04b-4700b1ca60e2","titel":"Preisanfrage Grütter"},{"lieferant_id":"7c6aa66d-0be2-406d-9a73-e967019c2077","titel":"Preisanfrage Däpp"}]}', now())
on conflict (schluessel) do nothing;
