-- Kacheltyp «Planungen» (Stefan 2026-12-09): wie Offerten mit Kunde + Drive-Ablage, aber ohne Offerten-Logik
-- (kein «Überarbeiten», keine Erinnerungen). Ablauf: Offerten → Planungen → «Offerte zugestellt».
insert into public.pendenz_art (id, titel, icon, farbe, sortierung, funktion, aktiv)
select 'planung', 'Planungen', icon, farbe, 21, false, true from public.pendenz_art where id = 'offerte'
on conflict (id) do nothing;

-- Pascals kopierte Offerten-Liste «Planungen» auf den neuen Typ umstellen
update public.pendenz_liste set art_id = 'planung' where art_id = 'offerte' and trim(titel) = 'Planungen';

-- «Projekte» in Mein Board heisst neu «Dringendes aus Projekten» (fester Name)
update public.pendenz_art set titel = 'Dringendes aus Projekten' where id = 'projekte_dringend';
update public.pendenz_liste set titel = 'Dringendes aus Projekten' where art_id = 'projekte_dringend';

-- Kundenordner automatisch auch für Karten in «Planungen»
create or replace function kundenordner_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'offerte'
     or exists (select 1 from pendenz_liste l where l.id = new.liste_id and (l.art_id in ('offerte', 'planung') or l.art_id like 'of\_%')) then
    perform kundenordner_melden(new.kunde_id);
  end if;
  return null;
exception when others then return null;
end $$;
revoke all on function kundenordner_trigger() from public, anon, authenticated;
