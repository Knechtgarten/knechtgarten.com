-- Arbeitssicherheit (2026-12-15): Mitarbeitende quittieren ihre Teilnahme an internen Kursen auf dem Handy.
-- Nur eigene Teilnahme, nur einmal (Zeitstempel bleibt als Nachweis), nur wenn der Kurs begonnen hat.
create or replace function public.as_quittieren(p_teilnahme uuid)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare v timestamptz;
begin
  update as_teilnahme t set quittiert_am = now()
    from planer_person p, as_kurs k
   where t.id = p_teilnahme and p.id = t.person_id and p.benutzer_id = auth.uid()
     and k.id = t.kurs_id and k.art = 'intern' and k.von <= current_date and t.quittiert_am is null
  returning t.quittiert_am into v;
  if v is null then raise exception 'Quittieren nicht möglich (schon quittiert oder nicht deine Teilnahme)'; end if;
  return v;
end $$;
revoke all on function public.as_quittieren(uuid) from public, anon;
grant execute on function public.as_quittieren(uuid) to authenticated;
