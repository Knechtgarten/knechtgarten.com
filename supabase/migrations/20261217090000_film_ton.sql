-- Erklärfilme: gesprochene Sätze als MP3 (öffentlich lesbar, nur erfundene Anleitungstexte). Schreiben nur über die Funktion film-stimme.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('film-ton', 'film-ton', true, 1048576, array['audio/mpeg']) on conflict (id) do nothing;
