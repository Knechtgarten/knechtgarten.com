-- Fehlender Lieferwagen aus der Fahrzeugliste: Dacia Dooker BE-531762 (Reserve, nach dem schmalen Fuso). 2026-11-28
insert into public.planer_ressource (typ, nummer, name, bereich, aktiv, sortierung)
select 'fahrzeug', 'BE-531762', 'Dacia Dooker', 'reserve', true, 115
where not exists (select 1 from public.planer_ressource where nummer = 'BE-531762');
select nummer, name, bereich, sortierung from public.planer_ressource where nummer = 'BE-531762';
