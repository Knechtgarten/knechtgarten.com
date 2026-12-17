-- Offerten-Board: Tag, an dem die Karte in «Zugestellt» kam. Ab da rechnet das Nachfass-Mail («Vor drei Wochen»).
alter table public.pendenz add column if not exists zugestellt_am date;

create or replace function public.pendenz_liste_seit() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.liste_id is not distinct from old.liste_id then return new; end if;
    new.liste_seit := now();
  end if;
  if exists (select 1 from pendenz_liste where id = new.liste_id and art_id = 'of_zugestellt') then
    new.zugestellt_am := (coalesce(new.liste_seit, now()) at time zone 'Europe/Zurich')::date;
  end if;
  return new;
end $$;
drop trigger if exists pendenz_liste_seit_trg on public.pendenz;
create trigger pendenz_liste_seit_trg before insert or update on public.pendenz for each row execute function pendenz_liste_seit();

-- Bestehende Karten: in «Zugestellt» genau, in «Nachfassen» geschätzt (kommt 12 Tage nach dem Zustellen dorthin), sonst leer
update public.pendenz p set zugestellt_am = case l.art_id when 'of_zugestellt' then (p.liste_seit at time zone 'Europe/Zurich')::date
    else greatest((p.erstellt_am at time zone 'Europe/Zurich')::date, (p.liste_seit at time zone 'Europe/Zurich')::date - 12) end
  from public.pendenz_liste l where l.id = p.liste_id and l.art_id in ('of_zugestellt', 'of_nachgefasst') and p.zugestellt_am is null;
