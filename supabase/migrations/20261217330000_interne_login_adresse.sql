-- Logins ohne Postfach für alle draussen (vorname.nachname@intern.knechtgarten.ch, nur persönlicher WhatsApp-Link)
insert into public.erlaubte_registrierungs_domain (domain) values ('intern.knechtgarten.ch') on conflict do nothing;
