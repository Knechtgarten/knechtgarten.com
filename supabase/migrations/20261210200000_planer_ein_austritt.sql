-- 2026-12-10: Planer zeigt vor dem Eintritt und nach dem Austritt einen grauen Balken. Nur diese zwei Daten, für alle Eingeloggten lesbar.
create or replace function planer_ein_austritt() returns table (benutzer_id uuid, eintritt date, austritt date)
language sql stable security definer set search_path = public as $$
  select b.id, b.eintritt, b.austritt from benutzer b
  where ist_eingeloggter_benutzer() and (b.eintritt is not null or b.austritt is not null);
$$;
grant execute on function planer_ein_austritt() to authenticated;
