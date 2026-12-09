-- 2026-12-10 (Entscheid Stefan): Wer keine Rechtegruppe hat, darf nichts (vorher: alles). Admin bleibt Admin.
CREATE OR REPLACE FUNCTION public.recht_wert(p_tool text, p_bereich text, p_aktion text)
 RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare b benutzer; g recht_gruppe; w text;
  jn boolean := p_aktion in ('erstellen', 'an', 'sichtbar');
begin
  select * into b from benutzer where id = auth.uid() and aktiv and rolle is not null;
  if b.id is null then return case when jn then 'N' else 'K' end; end if;
  if b.rolle = 'admin' then return case when jn then 'J' else 'A' end; end if;
  if b.recht_gruppe_id is null then return case when jn then 'N' else 'K' end; end if;
  select * into g from recht_gruppe where id = b.recht_gruppe_id;
  if g.ist_admin then return case when jn then 'J' else 'A' end; end if;
  select wert into w from recht_eintrag
    where gruppe_id = b.recht_gruppe_id and tool_key = p_tool and bereich_key = p_bereich and aktion = p_aktion;
  return coalesce(w, case when jn then 'N' else 'K' end);
end $function$;
-- Feiertage Kanton Bern 2028–2030 (Ostern 16.4.2028, 1.4.2029, 21.4.2030)
insert into public.planer_feiertag (datum, name)
select v.d::date, v.n from (values
 ('2028-01-01','Neujahr'),('2028-01-02','Berchtoldstag'),('2028-04-14','Karfreitag'),('2028-04-17','Ostermontag'),('2028-05-25','Auffahrt'),('2028-06-05','Pfingstmontag'),('2028-08-01','Bundesfeier'),('2028-12-25','Weihnachten'),('2028-12-26','Stephanstag'),
 ('2029-01-01','Neujahr'),('2029-01-02','Berchtoldstag'),('2029-03-30','Karfreitag'),('2029-04-02','Ostermontag'),('2029-05-10','Auffahrt'),('2029-05-21','Pfingstmontag'),('2029-08-01','Bundesfeier'),('2029-12-25','Weihnachten'),('2029-12-26','Stephanstag'),
 ('2030-01-01','Neujahr'),('2030-01-02','Berchtoldstag'),('2030-04-19','Karfreitag'),('2030-04-22','Ostermontag'),('2030-05-30','Auffahrt'),('2030-06-10','Pfingstmontag'),('2030-08-01','Bundesfeier'),('2030-12-25','Weihnachten'),('2030-12-26','Stephanstag')
) v(d, n) where not exists (select 1 from public.planer_feiertag f where f.datum = v.d::date);
select extract(year from datum)::int j, count(*) from public.planer_feiertag group by 1 order by 1;
