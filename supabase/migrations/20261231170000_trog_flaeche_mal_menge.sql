-- Trog, Hochbeet (Bepflanzung): Fläche gilt neu für alle Stück (× Menge).
-- Volumen, Volumen Erde und Trenngewebe hatten die Menge bisher selber drin → dort entfernt, Resultate bleiben gleich.
-- Kontrolle eingebaut: weicht ausser der Fläche etwas ab, bricht alles ab.
begin;
create or replace function pg_temp.rechne() returns table(fall int, spalte text, wert numeric) language plpgsql as $$
declare r record; s record; w jsonb; v numeric; begin
  for r in select row_number() over ()::int n, m, l, b, h, f from unnest(array[1,2,5]) m, unnest(array[200,55]) l, unnest(array[100]) b, unnest(array[25,50,80]) h, unnest(array[1,2,3]) f loop
    w := jsonb_build_object('be969646-db84-4382-bf88-4c37c0d58f9c', r.m, '299a6251-6c12-4d7a-95bf-5403a952cad0', r.l, '29e52626-7e45-4d7a-bf6f-dcf42b0c90dc', r.b,
      '58c33ba7-313b-4891-9866-4f920a826c6f', r.h, '8db75c46-2d78-4047-b3dc-467a68574fba', 1, '3b65983d-7c40-4b9b-ad94-962a7f8d90d8', r.f);
    for s in select id, name, ausdruck from eingabefeld_tabelle_spalte where eingabefeld_id = 'c9fbb2d8-42ab-4f9a-a5b6-017c57839bb9' and ist_berechnung order by reihenfolge loop
      v := eval_ausdruck(s.ausdruck, w); w := w || jsonb_build_object(s.id::text, v);
      fall := r.n; spalte := s.name; wert := round(v, 6); return next;
    end loop;
  end loop; end $$;
create temp table vorher on commit drop as select * from pg_temp.rechne();

update eingabefeld_tabelle_spalte set ausdruck = jsonb_set(ausdruck, '{args}', '[{"id":"be969646-db84-4382-bf88-4c37c0d58f9c","ref":"spalte"}]'::jsonb || (ausdruck->'args'))
  where id = 'eb1da15c-0d26-4f4c-9d4f-3109e61f2b8b' and jsonb_array_length(ausdruck->'args') = 3;
update eingabefeld_tabelle_spalte set ausdruck = ausdruck #- '{args,0}'
  where id in ('b8edd915-6c7c-40ab-a533-8e4e9ec8d585', '5172d10b-27fb-4d21-8eda-7c223f933560') and ausdruck#>>'{args,0,id}' = 'be969646-db84-4382-bf88-4c37c0d58f9c';
update eingabefeld_tabelle_spalte set ausdruck = ausdruck #- '{args,1,args,0}'
  where id = '49e23711-cd5f-4f8f-838b-bd7ab4c40a42' and ausdruck#>>'{args,1,args,0,id}' = 'be969646-db84-4382-bf88-4c37c0d58f9c';

do $$ declare n int; begin
  select count(*) into n from vorher v join pg_temp.rechne() r using (fall, spalte) where v.spalte <> 'Fläche' and v.wert is distinct from r.wert;
  if n > 0 then raise exception 'Abweichung in % Werten', n; end if;
  select count(*) into n from vorher v join pg_temp.rechne() r using (fall, spalte) where v.spalte = 'Fläche' and v.wert is distinct from r.wert;
  if n <> 36 then raise exception 'Fläche: % statt 36 geändert', n; end if;
end $$;
commit;
