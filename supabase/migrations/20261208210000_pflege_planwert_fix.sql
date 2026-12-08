-- Erlaubte Werte: genau oder Vierteltage von ¼ bis 5 Tage (vorher nur bis 1 Tag)
alter table pflege_kunde_arbeit drop constraint if exists pflege_kunde_arbeit_plan_wert_check;
alter table pflege_kunde_arbeit add constraint pflege_kunde_arbeit_plan_wert_check check (plan_wert = 'genau' or (plan_wert ~ '^\d+(\.\d+)?$' and plan_wert::numeric between .25 and 5 and (plan_wert::numeric * 4) = trunc(plan_wert::numeric * 4)));
alter table pflege_arbeit drop constraint if exists pflege_arbeit_plan_wert_check;
alter table pflege_arbeit add constraint pflege_arbeit_plan_wert_check check (plan_wert = 'genau' or (plan_wert ~ '^\d+(\.\d+)?$' and plan_wert::numeric between .25 and 5 and (plan_wert::numeric * 4) = trunc(plan_wert::numeric * 4)));
-- Planungswert (2026-12-08): «Automatisch» abgeschafft. Was bisher automatisch gerechnet wurde
-- (Zeit / 8,5 Std. pro Tag, aufs Viertel gerundet, mind. ¼ Tag), wird einmal fix eingetragen.
-- Zuerst Kundenarbeiten (mit ihrer eigenen Zeit), danach die Standardarbeiten. Sicherung der alten Werte (alle leer) in Tabellen.
create table if not exists sich_pflege_kunde_arbeit_planwert_20261208 as select id, plan_wert from pflege_kunde_arbeit where plan_wert is null;
create table if not exists sich_pflege_arbeit_planwert_20261208 as select id, plan_wert from pflege_arbeit where plan_wert is null;
update pflege_kunde_arbeit ka set plan_wert = trim_scale(greatest(.25, round(coalesce(ka.dauer_min, a.dauer_min, 60)::numeric / 60 / 8.5 * 4) / 4))::text
  from pflege_kunde_arbeit k2 left join pflege_arbeit a on a.id = k2.arbeit_id
  where k2.id = ka.id and ka.plan_wert is null;
update pflege_arbeit set plan_wert = trim_scale(greatest(.25, round(coalesce(dauer_min, 60)::numeric / 60 / 8.5 * 4) / 4))::text where plan_wert is null;

-- Neue Standardarbeit: ¼ Tag statt leer
alter table pflege_arbeit alter column plan_wert set default '0.25';
