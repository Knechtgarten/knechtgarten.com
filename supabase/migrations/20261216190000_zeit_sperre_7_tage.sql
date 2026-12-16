-- Erfassen nur noch 7 Tage zurück (Mittwoch → letzter Mittwoch), vorher 8 (Stefan 2026-12-16)
do $$ declare d text; begin
  select pg_get_functiondef('public.zeit_tag_sperre()'::regprocedure) into d;
  execute replace(replace(d, 'heute - 8', 'heute - 7'), 'mehr als 8 Tage', 'mehr als 7 Tage');
end $$;
