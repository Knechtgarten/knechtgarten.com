-- Ein Scan von Splat3D gehört höchstens zu einem Kunden (die Kachel hängt neue Scans selber an, auch wenn zwei Fenster offen sind)
create unique index if not exists garten_scan_dienst_einmal on public.garten_scan(dienst, dienst_id) where dienst_id is not null;
