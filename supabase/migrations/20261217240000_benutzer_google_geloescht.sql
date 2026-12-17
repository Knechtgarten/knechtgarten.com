-- Beim Archivieren wird das Gratis-Google-Konto gelöscht. Die Zeile bleibt, damit beim Zurückholen ein neues Konto entsteht.
alter table public.benutzer_google add column if not exists geloescht_am timestamptz;
