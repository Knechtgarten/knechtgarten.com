-- Bepflanzung (aktuelle Vorlage): U40-black und U50-grau waren mit «U40 Grau» hinterlegt. «Bepflanzung (alt)» bleibt unverändert.
do $$ declare p record; neu uuid; n int; begin
  for p in select * from (values ('1403f507-1d08-4dde-9fa2-0acef145cc6b'::uuid, 'Gefäss Atelier Vierkant U40 Schwarz'), ('9020b1b5-2d63-4fca-bb82-27a46984f187'::uuid, 'Gefäss Atelier Vierkant U50 Grau')) v(opt, artikel) loop
    select id into strict neu from artikel where bezeichnung = p.artikel;
    update ressourcenzeile r set artikel_id = neu from artikel a where a.id = r.artikel_id and r.option_id = p.opt and a.bezeichnung = 'Gefäss Atelier Vierkant U40 Grau';
    get diagnostics n = row_count;
    if n <> 1 then raise exception '%: % Zeilen statt 1', p.artikel, n; end if;
  end loop;
end $$;
