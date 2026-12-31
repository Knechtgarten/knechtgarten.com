-- Bepflanzung (aktuelle Vorlage): Elena 70 (124 l) und Elena 90 (280 l) hatten zu wenig Erde und Blähton.
-- Neu wie die übrigen Jaco-Gefässe: rund 80 % Erde (Sack 30 l), 20 % Blähton (Sack 50 l).
do $$ declare p record; n int; begin
  for p in select * from (values ('Elena 70 %', 'Ökohum Dach%30L', 2, 3.5), ('Elena 70 %', 'Ökohum Blähton 50l%', 0.3, 0.5),
                                 ('Elena 90 %', 'Ökohum Dach%30L', 3, 7.5), ('Elena 90 %', 'Ökohum Blähton 50l%', 0.5, 1.1)) v(opt, artikel, alt, neu) loop
    update ressourcenzeile r set menge_ausdruck = jsonb_set(r.menge_ausdruck, '{lit}', to_jsonb(p.neu))
    from artikel a, auswahloption o, auswahlfeld f, teilschritt t, arbeitsschritt s
    where a.id = r.artikel_id and o.id = r.option_id and f.id = o.auswahlfeld_id and t.id = f.teilschritt_id and s.id = t.arbeitsschritt_id
      and s.offertentyp_id = 'dbcfee98-d744-40f7-b558-cf89d0b2b3b5' and o.name like p.opt and a.bezeichnung ilike p.artikel
      and (r.menge_ausdruck->>'lit')::numeric = p.alt;
    get diagnostics n = row_count;
    if n <> 4 then raise exception '% / %: % Zeilen statt 4', p.opt, p.artikel, n; end if;
  end loop;
end $$;
