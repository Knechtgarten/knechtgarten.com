-- Staffelungen können den Verkaufspreis direkt in der Stufe führen (ohne Artikel): staffelgruppe.einheit gesetzt = Preis direkt
alter table staffelgruppe add column if not exists einheit text;
alter table staffelstufe add column if not exists preis numeric;
alter table staffelstufe alter column artikel_id drop not null;
alter table staffelstufe add constraint staffelstufe_artikel_oder_preis check (artikel_id is not null or preis is not null);
notify pgrst, 'reload schema';
