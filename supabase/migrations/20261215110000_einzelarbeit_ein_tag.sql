-- Einzelarbeit = ein Tag (2026-12-15): Einzelarbeiten (arbeit_id null) mit mehreren fixen Tagen in je eine Zeile pro Tag aufteilen.
-- Die bestehende Zeile behält den ersten Tag (ID bleibt), jeder weitere Tag wird eine eigene Einzelarbeit mit gleichen Angaben.
create table if not exists public.sich_pflege_einzel_tage_20261215 as
  select * from public.pflege_kunde_arbeit where arbeit_id is null and jsonb_array_length(coalesce(fixe_tage, '[]')) > 1;
alter table public.sich_pflege_einzel_tage_20261215 enable row level security;

insert into public.pflege_kunde_arbeit (kunde_kategorie_id, arbeit_id, titel, beschrieb, abgewaehlte_jahre, erstellt_am, kws_plus, kws_minus, kws,
  dauer_min, allein, anmelden, fixe_woche, standard_aus, fixe_tage, rhythmus_jahre, start_jahr, zustaendig_id, notiz, platz_reservieren, ende_jahr, plan_wert)
select s.kunde_kategorie_id, null, s.titel, s.beschrieb, s.abgewaehlte_jahre, s.erstellt_am, s.kws_plus, s.kws_minus, s.kws,
  s.dauer_min, s.allein, s.anmelden, s.fixe_woche, s.standard_aus, jsonb_build_array(t.tag), s.rhythmus_jahre, s.start_jahr, s.zustaendig_id, s.notiz, s.platz_reservieren, s.ende_jahr, s.plan_wert
from public.sich_pflege_einzel_tage_20261215 s
cross join lateral jsonb_array_elements(s.fixe_tage) with ordinality as t(tag, nr)
where t.nr > 1;

update public.pflege_kunde_arbeit ka set fixe_tage = jsonb_build_array(ka.fixe_tage -> 0)
 where ka.id in (select id from public.sich_pflege_einzel_tage_20261215);
