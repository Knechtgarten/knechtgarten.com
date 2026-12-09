-- Planer-Absenz «Urlaub» = unbezahlter Urlaub (Entscheid Stefan 2026-12-09); alter Titel bleibt in der Notiz.
update public.planer_einsatz
   set titel = 'Unbezahlter Urlaub',
       notiz = case when coalesce(notiz, '') = '' then 'Urlaub' else notiz || ' · Urlaub' end
 where art = 'absenz' and titel = 'Urlaub'
returning id, beginn::date, ende::date;
