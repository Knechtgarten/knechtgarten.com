// ============================================================================
// drive-ablage (Drive-Umbau Etappe 6, 2026-12-07) – Kundenablage «01_Kundendaten / Projekte» über das Firmenkonto (wie fotos)
// { aktion: 'laufend', kunde_id? }  → «1 Laufende Projekte» abgleichen: Verknüpfung auf den Kundenordner, solange der Kunde
//                                     ein offenes Projekt hat; kunde.drive_laufend true/false übersteuert von Hand (null = automatisch). Ohne kunde_id: alle (nur Admin).
//                                     Mit kunde_id ohne Anmeldung erlaubt (Aufruf aus dem DB-Trigger), gleicht nur mit der Datenbank ab.
// { aktion: 'archivieren', kunde_id } → Dateien direkt in 01-Offerten, 02-Rechnungen, 03-Pläne in deren Unterordner «Archiv» (angemeldet)
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';
const FIRMENKONTO = 'mail@knechtgarten.ch';
const ROOT = '0AEZm9ALFx3sgUk9PVA', ORDNER = 'application/vnd.google-apps.folder', SHORTCUT = 'application/vnd.google-apps.shortcut';
const LAUFEND = '1 Laufende Projekte';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const body = await req.json().catch(() => ({}));
    // Anmeldung (für alles ausser dem Abgleich eines einzelnen Kunden)
    const nutzer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: { user } } = await nutzer.auth.getUser().catch(() => ({ data: { user: null } }));
    const { data: ich } = user ? await admin.from('benutzer').select('id,rolle,aktiv').eq('id', user.id).maybeSingle() : { data: null };
    const angemeldet = !!ich?.rolle && ich.aktiv !== false;
    if (!(body.aktion === 'laufend' && body.kunde_id) && !angemeldet) return json({ error: 'Nicht angemeldet.' }, 401);

    // Google-Zugang Firmenkonto
    const { data: fb } = await admin.from('benutzer').select('id').ilike('email', FIRMENKONTO).maybeSingle();
    const { data: gv } = fb ? await admin.from('google_verbindung').select('refresh_token').eq('benutzer_id', fb.id).maybeSingle() : { data: null };
    if (!gv) return json({ error: 'Firmenkonto nicht mit Google verbunden' }, 500);
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ refresh_token: gv.refresh_token, client_id: CLIENT_ID, client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!, grant_type: 'refresh_token' }) });
    const tok = await tr.json(); if (!tr.ok) return json({ error: 'Google: ' + (tok.error_description || tok.error) }, 500);
    const gapi = async (pfad: string, init: RequestInit = {}): Promise<any> => {
      for (let v = 0; v < 5; v++) {
        const r = await fetch('https://www.googleapis.com/drive/v3/' + pfad, { ...init, headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json', ...(init.headers || {}) } });
        const t = await r.text();
        if (r.status === 429 || r.status >= 500 || (r.status === 403 && /rate|quota|limit/i.test(t))) { await new Promise((ok) => setTimeout(ok, 800 * 2 ** v)); continue; }
        if (!r.ok) throw new Error(`Google ${r.status}: ${t.slice(0, 200)}`);
        return t ? JSON.parse(t) : {};
      }
      throw new Error('Google: zu viele Wiederholungen');
    };
    const kinder = async (id: string, q = '') => { const out: any[] = []; let t = '';
      do { const p = new URLSearchParams({ q: `'${id}' in parents and trashed=false${q}`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'nextPageToken,files(id,name,mimeType,shortcutDetails)', pageSize: '1000' });
        if (t) p.set('pageToken', t); const d = await gapi('files?' + p); out.push(...(d.files || [])); t = d.nextPageToken || ''; } while (t);
      return out; };
    const ordnerNeu = (name: string, parent: string) => gapi('files?supportsAllDrives=true&fields=id', { method: 'POST', body: JSON.stringify({ name, mimeType: ORDNER, parents: [parent] }) });
    // Kundenordner: der ohne Jahr (neue Struktur), sonst der neuste
    const kundenordner = async (kid: string) => { const { data } = await admin.from('kunde_ordner').select('drive_id,name,jahr').eq('kunde_id', kid).order('jahr', { ascending: false, nullsFirst: true }).limit(1); return data?.[0] || null; };

    // ------------------------------------------------------------------ laufend
    if (body.aktion === 'laufend') {
      if (!body.kunde_id && ich?.rolle !== 'admin') return json({ error: 'Nur Admin' }, 403);
      const da = (await kinder(ROOT, ` and mimeType='${ORDNER}' and name='${LAUFEND}'`))[0];
      const lp: string = da ? da.id : (await ordnerNeu(LAUFEND, ROOT)).id;
      const vorhanden = (await kinder(lp)).filter((f) => f.mimeType === SHORTCUT);
      // Soll-Liste: Kunde → Ordner
      const kunden: string[] = [];
      if (body.kunde_id) kunden.push(String(body.kunde_id));
      else {
        const { data: pj } = await admin.from('projekt').select('kunde_id').is('archiviert_am', null).not('kunde_id', 'is', null).limit(5000);
        const { data: kl } = await admin.from('kunde').select('id').eq('drive_laufend', true).limit(5000);
        kunden.push(...new Set([...(pj || []).map((x: any) => x.kunde_id), ...(kl || []).map((x: any) => x.id)]));
      }
      const soll = new Map<string, { id: string; name: string }>(); // drive_id → Ordner
      const gepruefteOrdner = new Set<string>();
      for (const kid of kunden) {
        const { data: ko } = await admin.from('kunde_ordner').select('drive_id').eq('kunde_id', kid); (ko || []).forEach((x: any) => gepruefteOrdner.add(x.drive_id));
        const { count } = await admin.from('projekt').select('id', { count: 'exact', head: true }).eq('kunde_id', kid).is('archiviert_am', null);
        const { data: k } = await admin.from('kunde').select('drive_laufend').eq('id', kid).maybeSingle();
        if (!k || !(k.drive_laufend ?? count > 0)) continue; // null = automatisch (offenes Projekt), true/false = von Hand
        const o = await kundenordner(kid); if (!o) continue;
        const name = o.name || (await gapi(`files/${o.drive_id}?supportsAllDrives=true&fields=name`)).name;
        soll.set(o.drive_id, { id: o.drive_id, name });
      }
      let neu = 0, weg = 0;
      // weg: Verknüpfungen, die nicht (mehr) gelten – beim Einzelabgleich nur die Ordner dieses Kunden (oder Ziel unbekannt / im Papierkorb)
      for (const s of vorhanden) {
        const ziel = s.shortcutDetails?.targetId;
        const betrifft = !body.kunde_id || gepruefteOrdner.has(ziel);
        if (betrifft && !soll.has(ziel)) { await gapi(`files/${s.id}?supportsAllDrives=true`, { method: 'PATCH', body: JSON.stringify({ trashed: true }) }); weg++; }
        else if (soll.has(ziel)) soll.delete(ziel); // schon da
      }
      for (const o of soll.values()) {
        await gapi('files?supportsAllDrives=true&fields=id', { method: 'POST', body: JSON.stringify({ name: o.name, mimeType: SHORTCUT, parents: [lp], shortcutDetails: { targetId: o.id } }) }); neu++;
      }
      return json({ neu, weg });
    }

    // ------------------------------------------------------------------ archivieren
    if (body.aktion === 'archivieren') {
      const o = body.kunde_id ? await kundenordner(String(body.kunde_id)) : null;
      if (!o) return json({ error: 'Kein Kundenordner verknüpft.' }, 400);
      let n = 0; const wo: string[] = [];
      for (const u of (await kinder(o.drive_id, ` and mimeType='${ORDNER}'`)).filter((f) => /^0[123]\b/.test(f.name))) {
        const inhalt = await kinder(u.id), dateien = inhalt.filter((f) => f.mimeType !== ORDNER);
        if (!dateien.length) continue;
        const ar = inhalt.find((f) => f.mimeType === ORDNER && /^archiv$/i.test(f.name.trim()));
        const arId: string = ar ? ar.id : (await ordnerNeu('Archiv', u.id)).id;
        for (let i = 0; i < dateien.length; i += 5) await Promise.all(dateien.slice(i, i + 5).map((f) => gapi(`files/${f.id}?supportsAllDrives=true&addParents=${arId}&removeParents=${u.id}&fields=id`, { method: 'PATCH', body: '{}' })));
        n += dateien.length; wo.push(`${u.name} (${dateien.length})`);
      }
      return json({ verschoben: n, wo });
    }
    return json({ error: 'aktion unbekannt' }, 400);
  } catch (e) { return json({ error: String((e as Error).message) }, 500); }
});
