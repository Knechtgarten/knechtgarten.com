-- Objekt zur Hauptadresse machen (2026-12-02), z. B. wenn jemand fix ins Ferienhaus zieht.
-- Die Objektadresse wird Kundenadresse, die bisherige Hauptadresse wird ein Objekt «Bisherige Hauptadresse».
-- Alles, was am Objekt hing (Offerten, Pflege-Kategorien/Arbeiten, Fotos, Dokumente, Region), gehört danach
-- zur Hauptadresse – und umgekehrt. Offerten mit eingefrorener Adresse (adresse_fix) bleiben, wie sie sind.
-- Easybill wird danach vom Tool über easybill-kunde-aendern nachgeführt.
create or replace function public.kunde_objekt_zur_hauptadresse(p_objekt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  o kunde_objekt; k kunde; alt jsonb; y uuid; reg uuid;
begin
  if not kunde_darf_bearbeiten() then raise exception 'Keine Berechtigung, Kunden zu bearbeiten.'; end if;
  select * into o from kunde_objekt where id = p_objekt for update;
  if o.id is null then raise exception 'Objekt nicht gefunden.'; end if;
  if coalesce(o.strasse, '') = '' or coalesce(o.ort, '') = '' then raise exception 'Das Objekt braucht zuerst Strasse und Ort.'; end if;
  select * into k from kunde where id = o.kunde_id for update;
  alt := kunde_adresse_json(k);
  select region_id into reg from pflege_kunde where kunde_id = k.id;

  -- bisherige Hauptadresse wird ein Objekt
  insert into kunde_objekt (kunde_id, name, strasse, plz, ort, land, region_id, reihenfolge)
  values (k.id, 'Bisherige Hauptadresse', k.strasse, k.plz, k.ort, k.land, reg, coalesce(o.reihenfolge, 0))
  returning id into y;

  -- Zuordnungen tauschen (erst Hauptadresse -> neues Objekt, dann Objekt -> Hauptadresse)
  update offerte set objekt_id = y where kunde_id = k.id and objekt_id is null and adresse_fix is null;
  update offerte set objekt_id = null where kunde_id = k.id and objekt_id = o.id;
  update pflege_kunde_kategorie set objekt_id = y where kunde_id = k.id and objekt_id is null;
  update pflege_kunde_kategorie set objekt_id = null where kunde_id = k.id and objekt_id = o.id;
  update pflege_foto set objekt_id = y where kunde_id = k.id and objekt_id is null;
  update pflege_foto set objekt_id = null where kunde_id = k.id and objekt_id = o.id;
  update pflege_dokument set objekt_id = y where kunde_id = k.id and objekt_id is null;
  update pflege_dokument set objekt_id = null where kunde_id = k.id and objekt_id = o.id;
  update pflege_kunde set region_id = coalesce(o.region_id, region_id),
    notiz = case when coalesce(o.notiz, '') = '' then notiz else concat_ws(E'\n', nullif(notiz, ''), o.notiz) end
  where kunde_id = k.id;

  -- Objektadresse wird Kundenadresse
  update kunde set strasse = o.strasse, plz = o.plz, ort = o.ort, land = coalesce(o.land, land),
    geo_lat = null, geo_lon = null, geo_stand = null
  where id = k.id returning * into k;
  delete from kunde_objekt where id = o.id;

  insert into kunde_adresse_verlauf (kunde_id, alt, neu, art, quelle, objekt_id)
  values (k.id, alt, kunde_adresse_json(k), 'objekt_hauptadresse', 'tool', y);
  return jsonb_build_object('objekt_id', y, 'easybill_id', k.easybill_id);
end $$;
grant execute on function public.kunde_objekt_zur_hauptadresse(uuid) to authenticated;
