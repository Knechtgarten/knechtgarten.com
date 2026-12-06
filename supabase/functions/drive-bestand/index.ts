// ============================================================================
// Einmal-Funktion Drive-Umbau Etappe 1 (2026-12-06): liest den Bestand der geteilten Ablage «01_Kundendaten / Projekte»
// (nur Metadaten: Name, Typ, Ordner, Datum, Grösse – keine Inhalte) in die Tabelle drive_bestand.
// Zugang: Google-Verbindung des Firmenkontos (wie fotos). Aufruf nur mit Schlüssel (Header x-key = Secret DRIVE_BESTAND_KEY).
// Body: { token?: string }  → liest Seiten à 1000 Einträge, so viele in ~100 s gehen; Antwort { anzahl, weiter: token|null }.
// Nach dem Umbau wieder löschen.
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';
const FIRMENKONTO = 'mail@knechtgarten.ch';
const ROOT = '0AEZm9ALFx3sgUk9PVA';

Deno.serve(async (req) => {
  try {
    const key = Deno.env.get('DRIVE_BESTAND_KEY');
    if (!key || req.headers.get('x-key') !== key) return json({ error: 'kein Zugang' }, 403);
    const body = await req.json().catch(() => ({}));
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    // { aktion: 'rechnungen' } → Easybill-Kunden-IDs aller Rechnungen ab 1.1.2025 in drive_eb_aktiv (nur IDs, für die Regel A–Z/Archiv)
    if (body.aktion === 'rechnungen') {
      const auth = 'Basic ' + btoa(`${Deno.env.get('EASYBILL_EMAIL')}:${Deno.env.get('EASYBILL_API_KEY')}`);
      const ids = new Set<number>(); let seite = 1, seiten = 1;
      do {
        const r = await fetch(`https://api.easybill.de/rest/v1/documents?type=INVOICE&is_draft=0&document_date=2025-01-01,2026-12-31&limit=1000&page=${seite}`, { headers: { Authorization: auth } });
        if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 4000)); continue; }
        const d = await r.json(); if (!r.ok) return json({ error: 'Easybill ' + r.status }, 500);
        (d.items || []).forEach((x: any) => { if (x.customer_id) ids.add(x.customer_id); }); seiten = d.pages || 1; seite++;
      } while (seite <= seiten);
      const { error } = await admin.from('drive_eb_aktiv').upsert([...ids].map((eb_id) => ({ eb_id })));
      return json({ kunden: ids.size, seiten, error: error?.message });
    }
    // { aktion: 'belege', seite?: n } → alle Easybill-Belege (alle Typen/Jahre): Nummer, Typ, Kunde, Datum, Titel in drive_eb_dok (Etappe 2)
    if (body.aktion === 'belege') {
      const auth = 'Basic ' + btoa(`${Deno.env.get('EASYBILL_EMAIL')}:${Deno.env.get('EASYBILL_API_KEY')}`);
      let seite = body.seite || 1, seiten = seite, anzahl = 0; const start = Date.now();
      while (seite <= seiten && Date.now() - start < 100000) {
        const r = await fetch(`https://api.easybill.de/rest/v1/documents?limit=1000&page=${seite}`, { headers: { Authorization: auth } });
        if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 5000)); continue; }
        const d = await r.json(); if (!r.ok) return json({ error: 'Easybill ' + r.status, seite }, 500);
        const rows = (d.items || []).filter((x: any) => x.number).map((x: any) => ({ id: x.id, nummer: x.number, typ: x.type, eb_kunde: x.customer_id || null,
          datum: x.document_date || null, titel: x.title || null, entwurf: !!x.is_draft }));
        if (rows.length) { const { error } = await admin.from('drive_eb_dok').upsert(rows); if (error) return json({ error: 'DB: ' + error.message, seite }, 500); }
        anzahl += rows.length; seiten = d.pages || 1; seite++;
      }
      return json({ anzahl, weiter: seite <= seiten ? seite : null, seiten });
    }
    const secret = Deno.env.get('GOOGLE_CLIENT_SECRET')!;
    const { data: fb } = await admin.from('benutzer').select('id').ilike('email', FIRMENKONTO).maybeSingle();
    const { data: gv } = fb ? await admin.from('google_verbindung').select('refresh_token').eq('benutzer_id', fb.id).maybeSingle() : { data: null };
    if (!gv) return json({ error: 'Firmenkonto nicht mit Google verbunden' }, 500);
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ refresh_token: gv.refresh_token, client_id: CLIENT_ID, client_secret: secret, grant_type: 'refresh_token' }) });
    const tok = await tr.json(); if (!tr.ok) return json({ error: 'Google: ' + (tok.error_description || tok.error) }, 500);

    let token: string | null = body.token || null, anzahl = 0; const start = Date.now();
    do {
      const p = new URLSearchParams({ corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', pageSize: '1000',
        q: 'trashed = false', fields: 'nextPageToken,files(id,name,mimeType,parents,createdTime,modifiedTime,size)' });
      if (token) p.set('pageToken', token);
      const r = await fetch('https://www.googleapis.com/drive/v3/files?' + p, { headers: { Authorization: 'Bearer ' + tok.access_token } });
      const d = await r.json(); if (!r.ok) return json({ error: 'Drive: ' + (d?.error?.message || r.status), weiter: token, anzahl }, 500);
      const rows = (d.files || []).map((f: any) => ({ id: f.id, name: f.name, mime: f.mimeType, parent: (f.parents || [])[0] || null,
        erstellt: f.createdTime || null, geaendert: f.modifiedTime || null, groesse: f.size ? Number(f.size) : null, gelesen_am: new Date().toISOString() }));
      if (rows.length){ const { error } = await admin.from('drive_bestand').upsert(rows); if (error) return json({ error: 'DB: ' + error.message, weiter: token, anzahl }, 500); }
      anzahl += rows.length; token = d.nextPageToken || null;
    } while (token && Date.now() - start < 100000);
    return json({ anzahl, weiter: token });
  } catch (e) { return json({ error: String((e as Error).message || e) }, 500); }
});
