-- Pflege (2026-12-08): Standardarbeiten mit «Fixer Tag» beim Kunden werden normale Standardarbeiten.
-- Die Wochen der fixen Tage bleiben an, alle anderen Standardwochen werden beim Kunden weggelassen (kws_minus).
-- Voraussetzung: alle fixen Wochen sind Standardwochen der Arbeit (geprüft: 9 Zeilen).
update pflege_kunde_arbeit ka set
  standard_aus = false,
  kws_minus = coalesce((select array_agg(k order by k) from unnest(a.standard_kws) k
                        where k not in (select (f->>'kw')::int from jsonb_array_elements(ka.fixe_tage) f)), '{}'),
  fixe_tage = '[]'::jsonb
from pflege_arbeit a
where a.id = ka.arbeit_id and coalesce(array_length(a.standard_kws, 1), 0) > 0
  and jsonb_array_length(coalesce(ka.fixe_tage, '[]'::jsonb)) > 0
  and not exists (select 1 from jsonb_array_elements(ka.fixe_tage) f where not ((f->>'kw')::int = any(a.standard_kws)))
returning a.name::text, ka.kws_minus::text;
