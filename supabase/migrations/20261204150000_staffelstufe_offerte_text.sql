-- Staffelstufe: kurzer Text für die Offerte (Stefan 2026-12-04), leer = Artikelname
alter table public.staffelstufe add column if not exists offerte_text text;

update public.staffelstufe ss set offerte_text = v.t
from public.artikel a, (values
  ('Dryden Aqua Generator TOUCH 45-FC%',  'DA-GEN TOUCH 45-FC'),
  ('Dryden Aqua Generator TOUCH 90-FC%',  'DA-GEN TOUCH 90-FC'),
  ('Dryden Aqua Generator TOUCH 150-FC%', 'DA-GEN TOUCH 150-FC'),
  ('Dryden Aqua Generator TOUCH 45-RX%',  'DA-GEN TOUCH 45-RX'),
  ('Dryden Aqua Generator TOUCH 90-RX%',  'DA-GEN TOUCH 90-RX'),
  ('Dryden Aqua Generator TOUCH 150-RX%', 'DA-GEN TOUCH 150-RX'),
  ('DA-GEN SPACE 2.0 PRO Complete 45 Rx%',  'DA-GEN SPACE 2.0 PRO 45 Rx'),
  ('DA-GEN SPACE 2.0 PRO Complete 90 Rx%',  'DA-GEN SPACE 2.0 PRO 90 Rx'),
  ('DA-GEN SPACE 2.0 PRO Complete 150 Rx%', 'DA-GEN SPACE 2.0 PRO 150 Rx'),
  ('MIDA.Apollo GFK Filter Ø560 mit%', 'Filter Ø 560 mm'),
  ('MIDA.Apollo GFK Filter Ø630 mit%', 'Filter Ø 630 mm'),
  ('MIDA.Apollo GFK Filter Ø780 mit%', 'Filter Ø 780 mm'),
  ('MIDA.Apollo GFK Filter Ø560 Füllung%', 'Filterfüllung AFM Ø 560 mm'),
  ('MIDA.Apollo GFK Filter Ø630 Füllung%', 'Filterfüllung AFM Ø 630 mm'),
  ('MIDA.Apollo GFK Filter Ø780 Füllung%', 'Filterfüllung AFM Ø 780 mm'),
  ('Pentair Kartuschenfilter CC150%',  'Kartuschenfilter CC150'),
  ('Pentair Kartuschenfilter CC+320%', 'Kartuschenfilter CC+320')
) v(muster, t)
where a.id = ss.artikel_id and a.bezeichnung like v.muster and ss.offerte_text is null;

-- Wärmepumpen (Pooloptionen) einzeln in der Offerte
update public.ressourcenzeile rz set ist_eigene_offertenposition = true
from public.artikel a
where a.id = rz.artikel_id and a.bezeichnung like 'Aquark Wärmepumpe%' and rz.kategorie = 'material' and not rz.ist_eigene_offertenposition;
