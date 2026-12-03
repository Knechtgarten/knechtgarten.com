-- Stefan 2026-12-03: AVOR-Punkt «Subunternehmer bestellt» heisst neu «Kran bestellt» (Vorlage und laufende Projekte)
update public.projekt_einstellung set vorlage = replace(vorlage::text, '"Subunternehmer bestellt"', '"Kran bestellt"')::jsonb where id = 1;
update public.pendenz set titel = 'Kran bestellt' where projekt_punkt = 'sub' and titel = 'Subunternehmer bestellt';
