-- Google-Bewertung: Punkt heisst «… erstellen», Klick macht einen Gmail-Entwurf (Stefan 2026-12-04)
--   kunde.per_du          : zuletzt gewählte Anrede (true = Du, false = Sie, null = noch nie gewählt)
--   projekt_einstellung.bewertung_mail : Betreff + Text je Du/Sie, änderbar in Projekt-Einstellungen

alter table public.kunde add column if not exists per_du boolean;
alter table public.projekt_einstellung add column if not exists bewertung_mail jsonb;

update public.projekt_einstellung set bewertung_mail = jsonb_build_object(
  'sie', jsonb_build_object('betreff', 'Wie gefällt Ihnen Ihr Garten?', 'text',
    E'Vielen Dank, dass wir bei Ihnen im Garten arbeiten durften. Wir hoffen, Sie sind mit dem Resultat und unserem Service zufrieden.\n\n'
    || E'Über eine kurze Google-Bewertung würden wir uns sehr freuen. Sie hilft anderen Gartenbesitzern bei der Wahl – und uns, noch besser zu werden. Es dauert nur zwei Minuten:\n\n'
    || E'https://g.page/r/CUCIMWr1kKPoEB0/review\n\n'
    || E'Falls etwas nicht ganz passt, melden Sie sich bitte direkt bei uns – wir kümmern uns gerne darum.\n\n'
    || 'Freundliche Grüsse'),
  'du', jsonb_build_object('betreff', 'Wie gefällt dir dein Garten?', 'text',
    E'Vielen Dank, dass wir bei dir im Garten arbeiten durften. Wir hoffen, du bist mit dem Resultat und unserem Service zufrieden.\n\n'
    || E'Über eine kurze Google-Bewertung würden wir uns sehr freuen. Sie hilft anderen Gartenbesitzern bei der Wahl – und uns, noch besser zu werden. Es dauert nur zwei Minuten:\n\n'
    || E'https://g.page/r/CUCIMWr1kKPoEB0/review\n\n'
    || E'Falls etwas nicht ganz passt, melde dich bitte direkt bei uns – wir kümmern uns gerne darum.\n\n'
    || 'Freundliche Grüsse'))
where id = 1 and bewertung_mail is null;

-- Punkt umbenennen: Vorlage für neue Projekte + bestehende Projekte
update public.projekt_einstellung
   set vorlage = replace(vorlage::text, '"Google-Bewertung erstellt"', '"Google-Bewertung erstellen"')::jsonb
 where id = 1 and vorlage::text like '%"Google-Bewertung erstellt"%';
update public.pendenz set titel = 'Google-Bewertung erstellen'
 where projekt_punkt = 'google_bewertung' and titel = 'Google-Bewertung erstellt';
