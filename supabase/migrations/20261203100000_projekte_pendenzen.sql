-- Projekte ins Pendenzen-Tool (2026-12-03, Stefan «Ja, so bauen»)
-- Ein Projekt pro Kunde (immer höchstens ein laufendes). Jedes Projekt = eine Kachel (pendenz_liste) im Board «Projekte»,
-- grobe Schritte = Gruppen, Checklisten-Punkte = echte Pendenzen mit Fälligkeit (pendenz.datum) aus den Fristen.
-- Zusage einer Offerte (Pendenzen-Tool: Karte nach «Zugesagt»; Offertentool: Status zugesagt) legt das Projekt an
-- oder hängt die Offerte ans laufende Projekt (DB-Trigger, damit beide Wege gleich sind).

-- Board, Art, Verknüpfungen
alter table public.pendenz_board drop constraint if exists pendenz_board_typ_check;
alter table public.pendenz_board add constraint pendenz_board_typ_check check (typ = any (array['person','gemeinsam','firma','offerten','projekte']));
insert into public.pendenz_board (name, typ, mail_kuerzel)
select 'Projekte', 'projekte', 'projekte' where not exists (select 1 from public.pendenz_board where typ = 'projekte');
insert into public.pendenz_board_mitglied (board_id, benutzer_id)
select (select id from public.pendenz_board where typ = 'projekte'), m.benutzer_id
from public.pendenz_board_mitglied m join public.pendenz_board b on b.id = m.board_id and b.typ = 'offerten'
on conflict do nothing;
insert into public.pendenz_art (id, titel, icon, farbe, sortierung, funktion, aktiv)
values ('projekt', 'Projekt', 'plan', '#5F8A6B', 270, true, true) on conflict (id) do nothing;

alter table public.pendenz_liste add column if not exists projekt_id uuid references public.projekt(id) on delete cascade;
alter table public.pendenz add column if not exists projekt_punkt text;   -- Schlüssel aus der Vorlage (z. B. ab_versendet, eingereicht)
alter table public.projekt add column if not exists liste_id uuid references public.pendenz_liste(id) on delete set null,
  add column if not exists offerte_ids uuid[] not null default '{}';

-- Vorlage: Gruppen mit Punkten; f = Frist (Schlüssel in projekt_einstellung.fristen, Tage nach Zusage)
alter table public.projekt_einstellung add column if not exists vorlage jsonb;
update public.projekt_einstellung set vorlage = '[
  {"t":"Auftragsbestätigung","p":[{"k":"ab_versendet","t":"AB versendet","f":"ab"},{"k":"ab_erhalten","t":"AB unterschrieben zurück"}]},
  {"t":"Baubewilligung","p":[{"k":"auftrag","t":"Auftrag für Baubewilligung vom Kunden"},{"k":"planung","t":"Planungskosten verrechnet"},{"k":"fertig","t":"Gesuch fertiggestellt"},{"k":"unterschrift","t":"An den Kunden zur Unterschrift"},{"k":"eingereicht","t":"Bei der Gemeinde eingereicht","f":"bb"},{"k":"bb_erhalten","t":"Bewilligung erhalten"},{"k":"bb_kosten","t":"Bewilligungskosten verrechnet"}]},
  {"t":"AVOR","p":[{"k":"material","t":"Material bestellt","f":"avor_ohne_baustart"},{"k":"sub","t":"Subunternehmer bestellt"},{"k":"kunde","t":"Kunde über Termin informiert"},{"k":"leitungen","t":"Leitungspläne geprüft"},{"k":"maschinen","t":"Maschinen und Mulden reserviert"}]},
  {"t":"Vorarbeitertermin","p":[{"k":"va_vereinbart","t":"Termin vereinbart"},{"k":"va_am","t":"Termin durchgeführt"}]},
  {"t":"Akonto","p":[{"k":"ak1","t":"1. Akonto gestellt"}]},
  {"t":"Schlussrechnung","p":[{"k":"sr_erstellt","t":"Schlussrechnung erstellt"},{"k":"sr_versendet","t":"Schlussrechnung versendet"}]},
  {"t":"Zahlung","p":[{"k":"za_bezahlt","t":"Zahlung eingegangen"}]}
]'::jsonb where id = 1 and vorlage is null;

-- Kachel für ein Projekt anlegen (Liste + Gruppen + Pendenzen aus der Vorlage)
create or replace function public.projekt_kachel(p_projekt uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare pr projekt; b uuid; l uuid; g uuid; v jsonb; fr jsonb; grp jsonb; pt jsonb; i int := 0; j int; n int; kname text;
begin
  select * into pr from projekt where id = p_projekt; if pr.id is null then return null; end if;
  if pr.liste_id is not null then return pr.liste_id; end if;
  select id into b from pendenz_board where typ = 'projekte' limit 1;
  select name into kname from kunde where id = pr.kunde_id;
  select count(*) into n from pendenz_liste where board_id = b;
  insert into pendenz_liste (board_id, art_id, titel, bereich, x, y, projekt_id)
  values (b, 'projekt', coalesce(kname, pr.titel, 'Projekt'), 'mitte', 20, 20 + n * 20, pr.id) returning id into l;
  select vorlage, fristen into v, fr from projekt_einstellung where id = 1;
  for grp in select * from jsonb_array_elements(coalesce(v, '[]'::jsonb)) loop
    insert into pendenz_gruppe (liste_id, titel, sortierung, zu) values (l, grp->>'t', i, false) returning id into g; i := i + 1; j := 0;
    for pt in select * from jsonb_array_elements(coalesce(grp->'p', '[]'::jsonb)) loop
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt, datum)
      values (l, g, pt->>'t', 0, j, pr.projektleiter_id, pr.kunde_id, pt->>'k',
        case when pt ? 'f' and fr ? (pt->>'f') then coalesce(pr.zugesagt_am, current_date) + (fr->>(pt->>'f'))::int end);
      j := j + 1;
    end loop;
  end loop;
  update projekt set liste_id = l where id = pr.id;
  return l;
end $$;

-- Zusage: laufendes Projekt des Kunden suchen oder anlegen, Offerte anhängen
create or replace function public.projekt_starten(p_kunde uuid, p_offerte uuid default null, p_leiter uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid; kname text;
begin
  if p_kunde is null then return null; end if;
  select id into pid from projekt where kunde_id = p_kunde and archiviert_am is null order by erstellt_am desc limit 1;
  if pid is null then
    select name into kname from kunde where id = p_kunde;
    insert into projekt (kunde_id, titel, projektleiter_id, zugesagt_am, erstellt_von)
    values (p_kunde, kname, coalesce(p_leiter, auth.uid()), current_date, auth.uid()) returning id into pid;
  end if;
  perform projekt_kachel(pid);
  if p_offerte is not null then
    update projekt set offerte_ids = array(select distinct unnest(offerte_ids || p_offerte)) where id = pid and not (p_offerte = any(offerte_ids));
  end if;
  return pid;
end $$;
grant execute on function public.projekt_starten(uuid, uuid, uuid) to authenticated;
grant execute on function public.projekt_kachel(uuid) to authenticated;

create or replace function public.projekt_zusage_pendenz() returns trigger
language plpgsql security definer set search_path = public as $$
declare o text;
begin
  if new.offerte_status = 'zugesagt' and new.kunde_id is not null and (tg_op = 'INSERT' or old.offerte_status is distinct from 'zugesagt') then
    perform projekt_starten(new.kunde_id, null, coalesce(new.offerte_von, new.erstellt_von));
    foreach o in array coalesce(new.vorrat_offerte_ids::text[], '{}') loop
      perform projekt_starten(new.kunde_id, o::uuid, coalesce(new.offerte_von, new.erstellt_von));
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists projekt_zusage_trg on public.pendenz;
create trigger projekt_zusage_trg after insert or update of offerte_status on public.pendenz for each row execute function public.projekt_zusage_pendenz();

create or replace function public.projekt_zusage_offerte() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'zugesagt' and new.kunde_id is not null and old.status is distinct from 'zugesagt' then
    perform projekt_starten(new.kunde_id, new.id, new.erstellt_von);
  end if;
  return new;
end $$;
drop trigger if exists projekt_zusage_trg on public.offerte;
create trigger projekt_zusage_trg after update of status on public.offerte for each row execute function public.projekt_zusage_offerte();

-- Übernahme der laufenden Projekte: pro Kunde nur das neueste bleibt offen (ältere archiviert), Stand aus projekt.schritte abgehakt
do $$
declare pr projekt; s jsonb; l uuid; ok text[]; g uuid; e jsonb; n int;
begin
  update projekt p set archiviert_am = now()
  where archiviert_am is null and exists (select 1 from projekt q where q.kunde_id = p.kunde_id and q.archiviert_am is null and q.zugesagt_am > p.zugesagt_am);
  for pr in select * from projekt where archiviert_am is null and liste_id is null loop
    l := projekt_kachel(pr.id); s := coalesce(pr.schritte, '{}'::jsonb); ok := '{}';
    if coalesce((s#>>'{ab,stufe}')::int, 0) >= 1 then ok := ok || 'ab_versendet'::text; end if;
    if coalesce((s#>>'{ab,stufe}')::int, 0) >= 2 then ok := ok || 'ab_erhalten'::text; end if;
    ok := ok || array(select jsonb_object_keys(coalesce(s#>'{bb,punkte}', '{}'::jsonb)));
    if s#>>'{bb,erhalten}' is not null then ok := ok || 'bb_erhalten'::text; end if;
    if s#>>'{bb,kosten}' is not null then ok := ok || 'bb_kosten'::text; end if;
    -- eigene AVOR-Punkte als Pendenzen dazu
    select id into g from pendenz_gruppe where liste_id = l and titel = 'AVOR';
    n := 10;
    for e in select * from jsonb_array_elements(coalesce(s#>'{avor,eigene}', '[]'::jsonb)) loop
      insert into pendenz (liste_id, gruppe_id, titel, zeit, sortierung, erstellt_von, kunde_id, projekt_punkt)
      values (l, g, e->>'t', 0, n, pr.projektleiter_id, pr.kunde_id, e->>'k'); n := n + 1;
    end loop;
    ok := ok || array(select jsonb_object_keys(coalesce(s#>'{avor,punkte}', '{}'::jsonb)));
    if s#>>'{va,vereinbart}' is not null or s#>>'{va,am}' is not null then ok := ok || 'va_vereinbart'::text; end if;
    if s#>>'{va,am}' is not null then ok := ok || 'va_am'::text; end if;
    if jsonb_array_length(coalesce(s->'ak', '[]'::jsonb)) >= 1 then ok := ok || 'ak1'::text; end if;
    if coalesce((s#>>'{sr,stufe}')::int, 0) >= 1 then ok := ok || 'sr_erstellt'::text; end if;
    if coalesce((s#>>'{sr,stufe}')::int, 0) >= 2 then ok := ok || 'sr_versendet'::text; end if;
    if s#>>'{zahlung,stand}' = 'bezahlt' then ok := ok || 'za_bezahlt'::text; end if;
    update pendenz set erledigt = true, erledigt_am = now() where liste_id = l and projekt_punkt = any(ok);
    if coalesce((s#>>'{bb,keine}')::boolean, false) then
      delete from pendenz where liste_id = l and gruppe_id in (select id from pendenz_gruppe where liste_id = l and titel = 'Baubewilligung');
      delete from pendenz_gruppe where liste_id = l and titel = 'Baubewilligung';
    end if;
  end loop;
end $$;
