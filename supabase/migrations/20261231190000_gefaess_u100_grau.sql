-- Bepflanzung (aktuelle Vorlage): U100-grau mit «U100 Grau» statt «U10080 Grau». «Bepflanzung (alt)» bleibt unverändert.
do $$ declare neu uuid; n int; begin
  select id into strict neu from artikel where bezeichnung = 'Gefäss Atelier Vierkant U100 Grau';
  update ressourcenzeile r set artikel_id = neu from artikel a where a.id = r.artikel_id and r.option_id = '2e814ef8-0c2a-4ec4-a353-e62b3f67f4fb' and a.bezeichnung = 'Gefäss Atelier Vierkant U10080 Grau';
  get diagnostics n = row_count;
  if n <> 1 then raise exception '% Zeilen statt 1', n; end if;
end $$;
