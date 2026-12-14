-- Standardarbeit: Standardwert «Allein» (2026-12-14). Neue Kunden-Arbeiten übernehmen ihn, pro Kunde änderbar.
alter table public.pflege_arbeit add column if not exists allein boolean not null default false;

create or replace function public.pflege_kunde_arbeit_allein_std() returns trigger language plpgsql as $$
begin
  if new.arbeit_id is not null and coalesce(new.allein, false) = false then
    select coalesce(a.allein, false) into new.allein from public.pflege_arbeit a where a.id = new.arbeit_id;
    new.allein := coalesce(new.allein, false);
  end if;
  return new;
end $$;

drop trigger if exists pflege_kunde_arbeit_allein_std on public.pflege_kunde_arbeit;
create trigger pflege_kunde_arbeit_allein_std before insert on public.pflege_kunde_arbeit
  for each row execute function public.pflege_kunde_arbeit_allein_std();
