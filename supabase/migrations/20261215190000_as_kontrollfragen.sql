-- Kontrollfragen (2026-12-15): interne Kurse können Fragen haben; vor dem Quittieren auf dem Handy müssen alle richtig beantwortet sein.
-- as_kurs.fragen = [{frage, antworten:[...], richtig: <Index>}], as_teilnahme.antworten = gewählte Indexe (Nachweis), versuche = Anzahl Fehlversuche.
alter table public.as_kurs add column if not exists fragen jsonb not null default '[]'::jsonb;
alter table public.as_teilnahme add column if not exists antworten jsonb;
alter table public.as_teilnahme add column if not exists versuche smallint not null default 0;

drop function if exists public.as_quittieren(uuid);
create or replace function public.as_quittieren(p_teilnahme uuid, p_antworten jsonb default null)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v timestamptz; f jsonb; ok boolean := true; i int;
begin
  select k.fragen into f from as_teilnahme t join planer_person p on p.id = t.person_id join as_kurs k on k.id = t.kurs_id
   where t.id = p_teilnahme and p.benutzer_id = auth.uid() and k.art = 'intern' and k.von <= current_date and t.quittiert_am is null;
  if not found then raise exception 'Quittieren nicht möglich (schon quittiert oder nicht deine Teilnahme)'; end if;
  if jsonb_array_length(coalesce(f, '[]'::jsonb)) > 0 then
    if p_antworten is null or jsonb_typeof(p_antworten) <> 'array' or jsonb_array_length(p_antworten) <> jsonb_array_length(f) then ok := false;
    else
      for i in 0 .. jsonb_array_length(f) - 1 loop
        if (p_antworten->>i) is distinct from (f->i->>'richtig') then ok := false; end if;
      end loop;
    end if;
    if not ok then
      update as_teilnahme set versuche = versuche + 1 where id = p_teilnahme;
      return null;   -- nicht alle richtig: nichts quittiert
    end if;
  end if;
  update as_teilnahme set quittiert_am = now(), antworten = p_antworten where id = p_teilnahme returning quittiert_am into v;
  return v;
end $$;
revoke all on function public.as_quittieren(uuid, jsonb) from public, anon;
grant execute on function public.as_quittieren(uuid, jsonb) to authenticated;
