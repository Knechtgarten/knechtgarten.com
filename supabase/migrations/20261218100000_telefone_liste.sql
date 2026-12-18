-- Telefonnummern als Liste (2026-12-18): kontaktdaten.telefone = [{art, nummer, wer}], oberste = Standard.
-- Aus den Easybill-Feldern (mobil, telefon1, telefon2, fax) gelesen: 07x = Mobil, Firma = Geschäft sonst privat,
-- Zusatz «Er/Sie/Herr/Frau/Name» → wer, zwei Nummern in einem Feld → zwei Zeilen. Die alten Felder bleiben (Abbild für Easybill).
create or replace function public.kg_tel_wer(t text) returns text language sql immutable as $$
  select case when x ~* '^(er|herr|hr|mann|ehemann)$' then 'Er' when x ~* '^(sie|frau|fr|ehefrau)$' then 'Sie' else nullif(x, '') end
  from (select left(trim(both ' ()[]/:,;.-' from regexp_replace(coalesce(t, ''), '\s+', ' ', 'g')), 40) x) s $$;

create or replace function public.kg_tel_parse(kd jsonb, firma text) returns jsonb language plpgsql immutable as $$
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
  return res;
end $$;

-- Neue Kunden ohne Liste (z. B. aus Easybill, Zusatz «Er/Sie» usw.): Liste beim Speichern automatisch bilden
create or replace function public.kunde_telefone_fuellen() returns trigger language plpgsql as $$
begin
  if new.kontaktdaten is not null and jsonb_typeof(new.kontaktdaten) = 'object' and not (new.kontaktdaten ? 'telefone') then
    new.kontaktdaten := new.kontaktdaten || jsonb_build_object('telefone', kg_tel_parse(new.kontaktdaten, new.firma));
  end if;
  return new;
end $$;
drop trigger if exists kunde_telefone_fuellen on public.kunde;
create trigger kunde_telefone_fuellen before insert or update of kontaktdaten on public.kunde for each row execute function public.kunde_telefone_fuellen();

-- Einmalig: Sicherung, dann alle bestehenden Kunden übernehmen; E-Mail-Adressen aus Telefonfeldern zu den E-Mails
create table if not exists public.kunde_kontaktdaten_sich_20261218 as select id, kontaktdaten from public.kunde;
alter table public.kunde_kontaktdaten_sich_20261218 enable row level security;
update public.kunde k set kontaktdaten = k.kontaktdaten
  || jsonb_build_object('telefone', kg_tel_parse(k.kontaktdaten, k.firma))
  || jsonb_build_object('emails', coalesce(k.kontaktdaten->'emails', '[]'::jsonb) || coalesce((select jsonb_agg(m) from (select distinct trim(k.kontaktdaten->>x) m from unnest(array['mobil','telefon1','telefon2','fax']) x
       where k.kontaktdaten->>x ~ '@' and not coalesce(k.kontaktdaten->'emails', '[]'::jsonb) ? trim(k.kontaktdaten->>x)) s), '[]'::jsonb))
where jsonb_typeof(k.kontaktdaten) = 'object' and not (k.kontaktdaten ? 'telefone');
