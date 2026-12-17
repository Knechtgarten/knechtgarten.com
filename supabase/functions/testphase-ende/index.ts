// Testphase-Ende (Nacht auf 11.1.2027, per pg_cron ohne Anmeldung): löscht NUR Probe-Fotos (pflege_foto.probe) samt Dateien
// und legt den Drive-Ordner der Testfotos in den Papierkorb. Vor dem Ende der Testphase passiert nichts, mehrfacher Aufruf ist harmlos.
import { createClient } from 'npm:@supabase/supabase-js@2';
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com', FIRMENKONTO = 'mail@knechtgarten.ch', ROOT = '0AEZm9ALFx3sgUk9PVA';
const TESTORDNER = '_Testfotos (wird am 10. Januar gelöscht)';   // gleicher Name in functions/fotos
Deno.serve(async () => {
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: ende } = await db.rpc('testphase_ende');
    if (!ende || Date.now() < new Date(ende).getTime()) return json({ ok: false, grund: 'Testphase läuft noch' });
    let fotos = 0;
    for (let i = 0; i < 50; i++) {
      const { data, error } = await db.from('pflege_foto').select('id,storage_pfad').eq('probe', true).limit(100); if (error) throw error;
      if (!data?.length) break;
      const { error: e1 } = await db.storage.from('pflege-fotos').remove(data.flatMap(f => [f.storage_pfad, f.storage_pfad.replace(/\.jpg$/, '_t.jpg')])); if (e1) throw e1;
      const { error: e2 } = await db.from('pflege_foto').delete().in('id', data.map(f => f.id)).eq('probe', true); if (e2) throw e2;
      fotos += data.length;
    }
    const { data: fb } = await db.from('benutzer').select('id').ilike('email', FIRMENKONTO).maybeSingle();
    const { data: gv } = await db.from('google_verbindung').select('refresh_token').eq('benutzer_id', fb?.id).maybeSingle();
    const tok = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ refresh_token: gv!.refresh_token, client_id: CLIENT_ID, client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!, grant_type: 'refresh_token' }) })).json();
    const H = { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json' };
    const p = new URLSearchParams({ q: `'${ROOT}' in parents and trashed=false and mimeType='application/vnd.google-apps.folder' and name='${TESTORDNER}'`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'files(id)' });
    const r = await fetch('https://www.googleapis.com/drive/v3/files?' + p, { headers: H }), l = await r.json(); if (!r.ok) throw new Error('Drive ' + r.status);
    for (const o of l.files || []) {
      const x = await fetch(`https://www.googleapis.com/drive/v3/files/${o.id}?supportsAllDrives=true`, { method: 'PATCH', headers: H, body: '{"trashed":true}' }); if (!x.ok) throw new Error('Drive ' + x.status);
      await db.from('foto_ablage').delete().eq('ordner_id', o.id);
    }
    return json({ ok: true, fotos, ordner: (l.files || []).length });
  } catch (e) { return json({ error: String((e as any)?.message || e) }, 500); }
});
