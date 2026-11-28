-- Fahrzeug-Typ für Farbe und Sortierung im Einsatzplaner (2026-11-28): pflege | bau | service | reserve
alter table public.planer_ressource add column if not exists bereich text check (bereich in ('pflege', 'bau', 'service', 'reserve'));
update public.planer_ressource set bereich = 'pflege' where typ = 'fahrzeug' and nummer in ('BE-846047', 'BE-424586', 'BE-555732', 'BE-848254');
update public.planer_ressource set bereich = 'bau' where typ = 'fahrzeug' and nummer in ('BE-464602', 'BE-518853', 'BE-545313', 'BE-533628', 'BE-881138');
update public.planer_ressource set bereich = 'service' where typ = 'fahrzeug' and nummer in ('BE-759185', 'BE-668658');
update public.planer_ressource set bereich = 'reserve' where typ = 'fahrzeug' and nummer in ('BE-896782', 'BE-814529');
select bereich, count(*) from public.planer_ressource where typ = 'fahrzeug' group by 1 order by 1;
