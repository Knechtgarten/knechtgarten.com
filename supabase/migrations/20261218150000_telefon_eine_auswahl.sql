-- Telefon: eine Auswahl statt Art + Wer (2026-12-18). Mobil + Er/Sie → mobil_herr/mobil_frau, sonst mit Zusatz → andere mit Bezeichnung.
create or replace function public.kg_tel_einheitlich(liste jsonb) returns jsonb language sql immutable as $f$
  select coalesce(jsonb_agg(
    case
      when w = '' then jsonb_build_object('art', a, 'nummer', t->>'nummer', 'wer', '')
      when a = 'andere' then jsonb_build_object('art', a, 'nummer', t->>'nummer', 'wer', w)
      when a like 'mobil_%' and lower(w) in ('er','herr','mann') then jsonb_build_object('art','mobil_herr','nummer',t->>'nummer','wer','')
      when a like 'mobil_%' and lower(w) in ('sie','frau') then jsonb_build_object('art','mobil_frau','nummer',t->>'nummer','wer','')
      else jsonb_build_object('art','andere','nummer',t->>'nummer','wer',
        trim(case a when 'mobil_privat' then 'Mobil' when 'mobil_geschaeft' then 'Mobil Geschäft' when 'festnetz_privat' then 'Festnetz' when 'festnetz_geschaeft' then 'Festnetz Geschäft' when 'fax' then 'Fax' else '' end
          || ' ' || case when lower(w) in ('er','herr','mann') then 'Herr' when lower(w) in ('sie','frau') then 'Frau' else w end))
    end order by o), '[]'::jsonb)
  from jsonb_array_elements(coalesce(liste, '[]'::jsonb)) with ordinality x(t, o), lateral (select coalesce(t->>'art','') a, trim(coalesce(t->>'wer','')) w) z $f$;
CREATE OR REPLACE FUNCTION public.kg_tel_parse(kd jsonb, firma text)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare g text := case when coalesce(trim(firma), '') <> '' then '_geschaeft' else '_privat' end;
  f text; v text; m text[]; nums text[]; segs text[]; i int; pos int; nr text; dig text; art text; wer text; gs text; vor text; nach text;
  res jsonb := '[]'; seen text[] := '{}';
begin
  foreach f in array array['mobil', 'telefon1', 'telefon2', 'fax'] loop
    v := trim(coalesce(kd->>f, '')); if v = '' or v ~ '@' then continue; end if;  -- E-Mail im Telefonfeld: kommt zu den E-Mails (siehe unten)
    nums := array(select (regexp_matches(v, '(?:\+|00)?\d[\d ./-]{6,}\d', 'g'))[1]);
    if coalesce(array_length(nums, 1), 0) = 0 then
      res := res || jsonb_build_array(jsonb_build_object('art', 'andere', 'nummer', v, 'wer', '')); continue; end if;
    -- Text zwischen den Nummern: segs[1] vor der ersten, segs[i+1] nach der i-ten
    segs := array[]::text[]; pos := 1;
    for i in 1..array_length(nums, 1) loop
      segs := segs || substr(v, pos, strpos(substr(v, pos), nums[i]) - 1);
      pos := pos + strpos(substr(v, pos), nums[i]) - 1 + length(nums[i]);
    end loop; segs := segs || substr(v, pos);
    for i in 1..array_length(nums, 1) loop
      nr := regexp_replace(trim(nums[i]), '\s+', ' ', 'g'); dig := regexp_replace(nr, '[^\d+]', '', 'g');
      dig := regexp_replace(regexp_replace(dig, '^00', '+'), '^0', '+41');
      if dig ~ '^41\d{9}$' then dig := '+' || dig; elsif dig ~ '^[1-9]\d{8}$' then dig := '+41' || dig; end if;
      if dig = any(seen) then continue; end if; seen := seen || dig;
      vor := segs[i]; nach := segs[i + 1];
      -- «Geschäft», «Büro», «G» bzw. «Privat», «P» im Zusatz bestimmen die Art und fallen aus «wer» weg
      gs := case when (vor || ' ' || nach) ~* '(gesch|büro|buero|\mg\M)' then '_geschaeft' when (vor || ' ' || nach) ~* '(privat|\mp\M)' then '_privat' end;
      vor := regexp_replace(vor, '(geschäft|geschaeft|gesch\.?|privat|\mg\M|\mp\M)', '', 'gi'); nach := regexp_replace(nach, '(geschäft|geschaeft|gesch\.?|privat|\mg\M|\mp\M)', '', 'gi');
      art := case when dig ~ '^\+417[5-9]' or dig ~ '^\+491[5-7]' then 'mobil' || coalesce(gs, g)
                  when dig !~ '^\+41' then 'andere'
                  when f = 'fax' then 'fax' else 'festnetz' || coalesce(gs, g) end;
      wer := case when array_length(nums, 1) = 1 then kg_tel_wer(vor || ' ' || nach)
                  else coalesce(kg_tel_wer(vor), case when i = array_length(nums, 1) then kg_tel_wer(nach) end) end;
      res := res || jsonb_build_array(jsonb_build_object('art', art, 'nummer', nr, 'wer', coalesce(wer, '')));
    end loop;
  end loop;
  return kg_tel_einheitlich(res);
end $function$

;
-- Sicherung + Umstellung der bestehenden Nummern lief direkt (Tabelle kunde_telefone_sicherung_20261218b)
