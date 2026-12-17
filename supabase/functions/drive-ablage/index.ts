// ============================================================================
// drive-ablage (Drive-Umbau Etappe 6, 2026-12-07) – Kundenablage «01_Kundendaten / Projekte» über das Firmenkonto (wie fotos)
// { aktion: 'laufend', kunde_id? }  → «1 Laufende Projekte» abgleichen: Verknüpfung auf den Kundenordner, solange der Kunde
//                                     ein offenes Projekt hat; kunde.drive_laufend true/false übersteuert von Hand (null = automatisch). Ohne kunde_id: alle (nur Admin).
//                                     Mit kunde_id ohne Anmeldung erlaubt (Aufruf aus dem DB-Trigger), gleicht nur mit der Datenbank ab.
// { aktion: 'archivieren', kunde_id } → Dateien direkt in 01-Offerten, 02-Rechnungen, 03-Pläne in deren Unterordner «Archiv» (angemeldet)
// { aktion: 'kundenordner', kunde_id } → Kunde ohne Kundenordner: gleichnamigen in A–Z/Archiv übernehmen, sonst in A–Z anlegen
//                                     (DB-Trigger bei neuer Offerte, Häkchen bei neuem Kontakt; ohne Anmeldung, tut nur etwas, wenn noch kein Ordner da ist)
// { aktion: 'struktur', id? | start?, max?, trocken? } → fehlende Standard-Unterordner in A–Z-Kundenordnern ergänzen (nur Admin, 2026-12-09)
// { aktion: 'plaene', kunde_id }   → PDF und Bilder aus «03-Pläne» (ohne Archiv) aller Ordner des Kunden + Pläne aus «Pläne & Bewill.», nur ansehen.
//                                     Jede Datei mit eigenem Link (?datei=…&bis=…&sig=…), der nach 2 Stunden abläuft (2026-12-17)
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';
const FIRMENKONTO = 'mail@knechtgarten.ch';
const ROOT = '0AEZm9ALFx3sgUk9PVA', ORDNER = 'application/vnd.google-apps.folder', SHORTCUT = 'application/vnd.google-apps.shortcut';
const LAUFEND = '1 Laufende Projekte';
const AZ = '15h7c3CrA_QSgkPmrlXxZTRpa9SYwG7On', ARCHIV = '1MTG4v2D0Y1o-TtE-NElpjnJyBSTWtbfL';
// Unterordner eines neuen Kundenordners (gleich wie app/kg-kundenordner.js)
const STRUKTUR: [string, string[]][] = [['01-Offerten', ['Archiv']], ['02-Rechnungen', ['Archiv']], ['03-Pläne', ['Eingang Kunde, Architekt', 'Bestellskizzen', 'Archiv']], ['04-Beispielfotos', []], ['05-Baubewilligung', []], ['06-Bepflanzung', []], ['07-Pflege', []], ['08-Notizen', []], ['10-Lieferanten Bestellungen und Offerten', []], ['11-Lieferanten Rechnungen', []], ['12-Lieferanten Unterlagen und Merkblätter', []], ['20-Fotos Situation vorher', []], ['21-Fotos Bauablauf', []], ['22-Fotos Fertiggestellt', []], ['30-xxx', []], ['31-xxx', []], ['32-xxx', []]];

// Signatur für Plan-Links: aus Datei-ID und Ablaufzeit, mit dem Schlüssel der Funktion
async function signatur(id: string, bis: number): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('plan|' + Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${id}|${bis}`)));
  return [...s].map((x) => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const params = new URL(req.url).searchParams, datei = req.method === 'GET' ? params.get('datei') : null;
    if (req.method === 'GET') { // Plan öffnen: nur mit gültiger, nicht abgelaufener Signatur
      const bis = Number(params.get('bis')) || 0;
      if (!datei || bis < Date.now() || params.get('sig') !== await signatur(datei, bis)) return new Response('Dieser Link ist abgelaufen. Bitte den Plan in den Kontakten neu öffnen.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    const body = req.method === 'GET' ? {} as any : await req.json().catch(() => ({}));
    // Anmeldung (für alles ausser dem Abgleich eines einzelnen Kunden)
    const nutzer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: { user } } = await nutzer.auth.getUser().catch(() => ({ data: { user: null } }));
    const { data: ich } = user ? await admin.from('benutzer').select('id,rolle,aktiv').eq('id', user.id).maybeSingle() : { data: null };
    // Interner Folgeaufruf (Kette beim Ergänzen der Ordnerstruktur): mit dem Service-Schlüssel der Funktion selbst (2026-12-10)
    const intern = req.headers.get('x-kette') === Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const angemeldet = intern || (!!ich?.rolle && ich.aktiv !== false);
    if (!datei && !((body.aktion === 'laufend' || body.aktion === 'kundenordner') && body.kunde_id) && !angemeldet) return json({ error: 'Nicht angemeldet.' }, 401);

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
    const kundenordner = async (kid: string) => { const { data } = await admin.from('kunde_ordner').select('drive_id,name,jahr').eq('kunde_id', kid).is('objekt_id', null).order('jahr', { ascending: false, nullsFirst: true }).limit(1); return data?.[0] || null; };
    // Objektordner (2026-12-11): eigener Ordner eines Objekts des Kunden
    const objektordner = async (oid: string) => { const { data } = await admin.from('kunde_ordner').select('drive_id,name,kunde_id').eq('objekt_id', oid).limit(1); return data?.[0] || null; };

    // ------------------------------------------------------------------ plaene
    if (datei) {
      const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(datei)}?alt=media&supportsAllDrives=true`, { headers: { Authorization: 'Bearer ' + tok.access_token } });
      if (!r.ok) return new Response('Der Plan konnte nicht geladen werden.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      const name = params.get('name') || 'Plan';
      return new Response(r.body, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/pdf', 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(name)}`, 'Cache-Control': 'private, max-age=600', 'X-Content-Type-Options': 'nosniff' } });
    }
    if (body.aktion === 'plaene') {
      const kid = String(body.kunde_id || ''); if (!kid) return json({ error: 'kunde_id fehlt' }, 400);
      if (!intern) { // wer Kontakte sehen darf, darf auch die Pläne sehen
        const [a, b] = await Promise.all([nutzer.rpc('recht_darf', { p_tool: 'offerten', p_bereich: 'kunden', p_aktion: 'anzeigen' }), nutzer.rpc('recht_darf', { p_tool: 'pflege', p_bereich: 'kunden', p_aktion: 'anzeigen' })]);
        if (a.data !== true && b.data !== true) return json({ error: 'Kein Zugriff.' }, 403);
      }
      const bis = Date.now() + 2 * 3600e3, plaene: any[] = [];
      const kinderM = async (id: string) => { const p = new URLSearchParams({ q: `'${id}' in parents and trashed=false`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'files(id,name,mimeType,modifiedTime)', pageSize: '200', orderBy: 'name' }); return (await gapi('files?' + p)).files || []; };
      const { data: ord } = await admin.from('kunde_ordner').select('drive_id,objekt_id,jahr').eq('kunde_id', kid);
      const lesen = async (id: string, gruppe: string, tiefe: number): Promise<void> => {
        for (const f of await kinderM(id)) {
          if (f.mimeType === ORDNER) { if (tiefe < 2 && !/^archiv$/i.test(f.name.trim())) await lesen(f.id, f.name, tiefe + 1); continue; }
          if (f.mimeType !== 'application/pdf' && !/^image\/(jpeg|png|webp|gif)$/.test(f.mimeType)) continue;
          const u = new URLSearchParams({ datei: f.id, bis: String(bis), sig: await signatur(f.id, bis), name: f.name });
          plaene.push({ name: f.name.replace(/\.(pdf|jpe?g|png|webp|gif)$/i, ''), gruppe, am: f.modifiedTime, bild: f.mimeType !== 'application/pdf', url: `${url}/functions/v1/drive-ablage?${u}` });
        }
      };
      await Promise.all((ord || []).map(async (o: any) => { for (const u of await kinder(o.drive_id, ` and mimeType='${ORDNER}'`)) if (/^03\b/.test(u.name)) await lesen(u.id, '', 0); }));
      // Situations- und Projektplan aus «Pläne & Bewilligungen»
      const { data: bew } = await admin.from('bewilligung').select('dateien').eq('kunde_id', kid);
      for (const b of bew || []) for (const [k, titel] of [['projekt', 'Situationsplan Projekt'], ['umgebung', 'Umgebungsplan']]) {
        const d = (b.dateien as any)?.[k]; if (!d?.pfad) continue;
        const { data: s } = await admin.storage.from('bew-unterlagen').createSignedUrl(d.pfad, 7200);
        if (s?.signedUrl) plaene.push({ name: titel, gruppe: 'Baugesuch', am: d.am, bild: false, url: s.signedUrl });
      }
      plaene.sort((a, b) => a.gruppe.localeCompare(b.gruppe, 'de') || a.name.localeCompare(b.name, 'de'));
      return json({ plaene });
    }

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
        const { data: ol } = await admin.from('kunde_objekt').select('kunde_id').eq('drive_laufend', true).limit(5000);
        kunden.push(...new Set([...(pj || []).map((x: any) => x.kunde_id), ...(kl || []).map((x: any) => x.id), ...(ol || []).map((x: any) => x.kunde_id)]));
      }
      const soll = new Map<string, { id: string; name: string }>(); // drive_id → Ordner
      const gepruefteOrdner = new Set<string>();
      for (const kid of kunden) {
        const { data: ko } = await admin.from('kunde_ordner').select('drive_id').eq('kunde_id', kid); (ko || []).forEach((x: any) => gepruefteOrdner.add(x.drive_id));
        const { count } = await admin.from('projekt').select('id', { count: 'exact', head: true }).eq('kunde_id', kid).is('archiviert_am', null);
        const { data: k } = await admin.from('kunde').select('drive_laufend').eq('id', kid).maybeSingle();
        // Objektordner mit Häkchen (kunde_objekt.drive_laufend) gelten unabhängig vom Hauptordner (2026-12-11)
        const { data: ob } = await admin.from('kunde_objekt').select('id').eq('kunde_id', kid).eq('drive_laufend', true);
        for (const x of ob || []) { const oo = await objektordner(x.id); if (oo) soll.set(oo.drive_id, { id: oo.drive_id, name: oo.name || (await gapi(`files/${oo.drive_id}?supportsAllDrives=true&fields=name`)).name }); }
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
      const o = body.objekt_id ? await objektordner(String(body.objekt_id)) : body.kunde_id ? await kundenordner(String(body.kunde_id)) : null;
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
    // ------------------------------------------------------------------ kundenordner
    // Kunde ohne Kundenordner: gleichnamigen Ordner in «2 Kunden A–Z» / «3 Kundenarchiv» übernehmen, sonst neu anlegen (mit Unterordnern)
    if (body.aktion === 'kundenordner') {
      const kid = String(body.kunde_id || ''); if (!kid) return json({ error: 'kunde_id fehlt' }, 400);
      const schon = await kundenordner(kid); if (schon) return json({ schon: true, id: schon.drive_id, name: schon.name });
      const { data: k } = await admin.from('kunde').select('name,vorname,nachname,firma,strasse,ort,kundennummer').eq('id', kid).maybeSingle();
      if (!k) return json({ error: 'Kunde nicht gefunden' }, 404);
      const ort = String(k.ort || '').replace(/^\d{4}\s*/, '').trim();
      const wer = k.nachname ? [k.nachname, k.vorname].filter(Boolean).join(' ') : (k.firma || k.name || 'Kunde');
      const basis = [wer, String(k.strasse || '').trim(), ort].filter(Boolean).join(', ').replace(/[\/\\:*?"<>|]/g, '-');
      const wort = basis.split(/[\s,]+/)[0].replace(/['\\]/g, '\\$&');
      const treffer = (await Promise.all([AZ, ARCHIV].map(async (p) => (await kinder(p, ` and mimeType='${ORDNER}' and name contains '${wort}'`)).map((f) => ({ ...f, wo: p })))))
        .flat().filter((f) => { const n = f.name.toLowerCase(), b = basis.toLowerCase(); return n === b || n.startsWith(b + ' ('); })
        .sort((a, b) => (a.wo === AZ ? 0 : 1) - (b.wo === AZ ? 0 : 1));
      let id = '', name = '', neu = false;
      if (treffer.length) { id = treffer[0].id; name = treffer[0].name; }
      else {
        const da = new Set((await kinder(AZ, ` and mimeType='${ORDNER}' and name contains '${wort}'`)).map((f) => f.name.toLowerCase()));
        name = basis; if (da.has(name.toLowerCase())) name = `${basis} (${k.kundennummer || 'neu'})`;
        let n = 2; while (da.has(name.toLowerCase())) name = `${basis} (${n++})`;
        id = (await ordnerNeu(name, AZ)).id; neu = true;
        for (const [u, unter] of STRUKTUR) { const o = await ordnerNeu(u, id); for (const x of unter) await ordnerNeu(x, o.id); }
      }
      if (await kundenordner(kid)) return json({ schon: true }); // inzwischen von anderswo verknüpft
      const { error } = await admin.from('kunde_ordner').insert({ kunde_id: kid, jahr: null, drive_id: id, name }); if (error) throw error;
      return json({ id, name, neu, wo: neu ? '2 Kunden A–Z' : treffer[0].wo === AZ ? '2 Kunden A–Z' : '3 Kundenarchiv' });
    }
    // ------------------------------------------------------------------ objektordner (2026-12-11)
    // Eigener Ordner für ein Objekt des Kunden in «2 Kunden A–Z»: «Kunde, Objekt Strasse, Ort» (Kunde wie beim Kundenordner, ohne dessen Adresse).
    // Gleichnamigen Ordner in A–Z/Archiv übernehmen, sonst mit allen Unterordnern anlegen.
    if (body.aktion === 'objektordner') {
      const oid = String(body.objekt_id || ''); if (!oid) return json({ error: 'objekt_id fehlt' }, 400);
      const schon = await objektordner(oid); if (schon) return json({ schon: true, id: schon.drive_id, name: schon.name });
      const { data: ob } = await admin.from('kunde_objekt').select('id,kunde_id,name,strasse,ort').eq('id', oid).maybeSingle();
      if (!ob) return json({ error: 'Objekt nicht gefunden' }, 404);
      const { data: k } = await admin.from('kunde').select('name,vorname,nachname,firma').eq('id', ob.kunde_id).maybeSingle();
      if (!k) return json({ error: 'Kunde nicht gefunden' }, 404);
      // Kunde wie im Namen des Kundenordners (damit der Objektordner in A–Z direkt darunter steht), sonst wie beim Anlegen
      const haupt = await kundenordner(ob.kunde_id), vorne = String(haupt?.name || '').split(',')[0].trim();
      const wer = vorne || (k.nachname ? [k.nachname, k.vorname].filter(Boolean).join(' ') : (k.firma || k.name || 'Kunde'));
      const wo = [String(ob.strasse || ob.name || '').trim(), String(ob.ort || '').replace(/^\d{4}\s*/, '').trim()].filter(Boolean).join(', ');
      if (!wo) return json({ error: 'Objekt ohne Adresse' }, 400);
      const basis = `${wer}, Objekt ${wo}`.replace(/[\/\\:*?"<>|]/g, '-');
      const wort = basis.split(/[\s,]+/)[0].replace(/['\\]/g, '\\$&');
      const treffer = (await Promise.all([AZ, ARCHIV].map(async (p) => (await kinder(p, ` and mimeType='${ORDNER}' and name contains '${wort}'`)).map((f) => ({ ...f, wo: p })))))
        .flat().filter((f) => f.name.toLowerCase() === basis.toLowerCase()).sort((a, b) => (a.wo === AZ ? 0 : 1) - (b.wo === AZ ? 0 : 1));
      let id = '', name = basis, neu = false;
      if (treffer.length) { id = treffer[0].id; name = treffer[0].name; }
      else { id = (await ordnerNeu(name, AZ)).id; neu = true; await Promise.all(STRUKTUR.map(async ([u, unter]) => { const o = await ordnerNeu(u, id); for (const x of unter) await ordnerNeu(x, o.id); })); }
      if (await objektordner(oid)) return json({ schon: true });
      const { error } = await admin.from('kunde_ordner').insert({ kunde_id: ob.kunde_id, objekt_id: oid, jahr: null, drive_id: id, name }); if (error) throw error;
      return json({ id, name, neu, wo: neu || treffer[0]?.wo === AZ ? '2 Kunden A–Z' : '3 Kundenarchiv' });
    }
    // ------------------------------------------------------------------ struktur (2026-12-09, nur Admin)
    // Fehlende Standard-Unterordner (STRUKTUR) in Kundenordnern von «2 Kunden A–Z» ergänzen – nur leere Ordner anlegen,
    // nichts verschieben/löschen. { id } = ein Ordner, sonst alle in A–Z (oder { wo: 'archiv' } = «3 Kundenarchiv», 2026-12-10) ab { start } (max { max }); { trocken: true } = nur zählen.
    if (body.aktion === 'struktur') {
      if (!intern && ich?.rolle !== 'admin') return json({ error: 'Nur Admin' }, 403);
      const norm = (s: string) => s.trim().toLowerCase();
      const alle = body.id ? [{ id: String(body.id), name: '' }] : (await kinder(body.wo === 'archiv' ? ARCHIV : AZ, ` and mimeType='${ORDNER}'`)).sort((a, b) => a.name.localeCompare(b.name));
      const start = Number(body.start) || 0, max = Number(body.max) || 40, teil = alle.slice(start, start + max);
      if (body.kette && start) { const { data: st } = await admin.from('app_einstellung').select('wert').eq('schluessel', 'drive_struktur_kette').maybeSingle(); if (JSON.parse(st?.wert || '{}').naechster !== start) return json({ abgebrochen: true }); }
      let neu = 0; const liste: string[] = [];
      const eins = async (k: { id: string; name: string }) => {
        const da = new Map((await kinder(k.id, ` and mimeType='${ORDNER}'`)).map((f) => [norm(f.name), f.id]));
        const fehlt: string[] = [];
        for (const [u, unter] of STRUKTUR) {
          let uid = da.get(norm(u));
          if (!uid) { fehlt.push(u); if (!body.trocken) uid = (await ordnerNeu(u, k.id)).id; neu++; }
          if (!unter.length) continue;
          const drin = uid && da.has(norm(u)) ? new Set((await kinder(uid, ` and mimeType='${ORDNER}'`)).map((f) => norm(f.name))) : new Set<string>();
          for (const x of unter) if (!drin.has(norm(x))) { fehlt.push(`${u} › ${x}`); if (!body.trocken && uid) await ordnerNeu(x, uid); neu++; }
        }
        if (fehlt.length) liste.push(`${k.name || k.id}: ${fehlt.length}`);
      };
      for (let i = 0; i < teil.length; i += 4) await Promise.all(teil.slice(i, i + 4).map(eins));
      // { kette: true }: nächstes Paket selber anstossen (läuft auf dem Server weiter, ohne offenen Browser-Tab); Stand in app_einstellung 'drive_struktur_kette'
      if (body.kette && !body.trocken) {
        const naechster = start + teil.length < alle.length ? start + teil.length : null;
        await admin.from('app_einstellung').upsert({ schluessel: 'drive_struktur_kette', wert: JSON.stringify({ wo: body.wo || 'az', naechster, total: alle.length, neu }), aktualisiert_am: new Date().toISOString() }, { onConflict: 'schluessel' }).then(() => {}, () => {});
        if (naechster != null) {
          const weiter = fetch(url + '/functions/v1/drive-ablage', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-kette': Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, Authorization: 'Bearer ' + Deno.env.get('SUPABASE_ANON_KEY') },
            body: JSON.stringify({ aktion: 'struktur', wo: body.wo, start: naechster, max, kette: true }) }).catch(() => {});
          // @ts-ignore EdgeRuntime gibt es in Supabase
          if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(new Promise((ok) => setTimeout(ok, 3000)).then(() => weiter)); else await new Promise((ok) => setTimeout(ok, 1500));
        }
      }
      return json({ total: alle.length, bearbeitet: teil.length, naechster: start + teil.length < alle.length ? start + teil.length : null, neu, trocken: !!body.trocken, liste });
    }
    // ------------------------------------------------------------------ doppelt (2026-12-11, nur Admin)
    // Gleichnamige Unterordner in Kundenordnern zusammenführen (entstanden 2026-12-10, als die Struktur-Kette doppelt lief):
    // Inhalt des zweiten Ordners in den ersten verschieben (gleichnamige Unterordner rekursiv), leeren Ordner in den Papierkorb (wiederherstellbar).
    if (body.aktion === 'doppelt') {
      if (!intern && ich?.rolle !== 'admin') return json({ error: 'Nur Admin' }, 403);
      const norm = (s: string) => s.trim().toLowerCase(), tr = !!body.trocken;
      const alle = body.id ? [{ id: String(body.id), name: '' }] : (await kinder(body.wo === 'archiv' ? ARCHIV : AZ, ` and mimeType='${ORDNER}'`)).sort((a, b) => a.name.localeCompare(b.name));
      const start = Number(body.start) || 0, max = Number(body.max) || 10, teil = alle.slice(start, start + max);
      // nie zwei Ketten gleichzeitig: ein Paket, das nicht dran ist, hört auf (so entstanden die doppelten Ordner)
      if (body.kette && start) { const { data: st } = await admin.from('app_einstellung').select('wert').eq('schluessel', 'drive_doppelt_kette').maybeSingle(); if (JSON.parse(st?.wert || '{}').naechster !== start) return json({ abgebrochen: true }); }
      let weg = 0, verschoben = 0; const liste: string[] = [];
      const zusammen = async (keepId: string, otherId: string) => {
        const [ki, oi] = await Promise.all([kinder(keepId), kinder(otherId)]);
        const kOrd = new Map(ki.filter((f) => f.mimeType === ORDNER).map((f) => [norm(f.name), f.id]));
        for (const f of oi) {
          const gleich = f.mimeType === ORDNER ? kOrd.get(norm(f.name)) : null;
          if (gleich) await zusammen(gleich, f.id);
          else { if (!tr) await gapi(`files/${f.id}?supportsAllDrives=true&addParents=${keepId}&removeParents=${otherId}&fields=id`, { method: 'PATCH', body: '{}' }); verschoben++; }
        }
        if (!tr) await gapi(`files/${otherId}?supportsAllDrives=true`, { method: 'PATCH', body: JSON.stringify({ trashed: true }) }); weg++;
      };
      const ordnen = async (id: string, tiefe: number): Promise<number> => {
        const ord = (await kinder(id, ` and mimeType='${ORDNER}'`)); const g = new Map<string, any[]>(); ord.forEach((f) => { const k = norm(f.name); g.set(k, [...(g.get(k) || []), f]); });
        let n = 0;
        for (const l of g.values()) { if (l.length < 2) continue;
          // behalten: der mit dem meisten Inhalt
          const mit = await Promise.all(l.map(async (f) => ({ f, n: (await kinder(f.id)).length }))); mit.sort((a, b) => b.n - a.n);
          for (const x of mit.slice(1)) { await zusammen(mit[0].f.id, x.f.id); n++; } }
        // eine Ebene tiefer nur, wo die Vorlage Unterordner hat (01/02/03 › Archiv …)
        if (tiefe > 0) for (const f of (n ? await kinder(id, ` and mimeType='${ORDNER}'`) : ord).filter((f) => /^0[123]\b/.test(f.name))) n += await ordnen(f.id, tiefe - 1);
        return n;
      };
      const eins = async (k: { id: string; name: string }) => { const n = await ordnen(k.id, 1); if (n) liste.push(`${k.name || k.id}: ${n}`); };
      for (let i = 0; i < teil.length; i += 3) await Promise.all(teil.slice(i, i + 3).map(eins));
      if (body.kette && !tr) {
        const naechster = start + teil.length < alle.length ? start + teil.length : null;
        const { data: alt } = await admin.from('app_einstellung').select('wert').eq('schluessel', 'drive_doppelt_kette').maybeSingle();
        const a0 = start ? JSON.parse(alt?.wert || '{}') : {};
        await admin.from('app_einstellung').upsert({ schluessel: 'drive_doppelt_kette', wert: JSON.stringify({ wo: body.wo || 'az', naechster, total: alle.length, weg: (a0.weg || 0) + weg, verschoben: (a0.verschoben || 0) + verschoben, kunden: (a0.kunden || 0) + liste.length }), aktualisiert_am: new Date().toISOString() }, { onConflict: 'schluessel' });
        if (naechster != null) {
          const weiter = fetch(url + '/functions/v1/drive-ablage', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-kette': Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, Authorization: 'Bearer ' + Deno.env.get('SUPABASE_ANON_KEY') },
            body: JSON.stringify({ aktion: 'doppelt', wo: body.wo, start: naechster, max, kette: true }) }).catch(() => {});
          // @ts-ignore EdgeRuntime gibt es in Supabase
          if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(new Promise((ok) => setTimeout(ok, 3000)).then(() => weiter)); else await new Promise((ok) => setTimeout(ok, 1500));
        }
      }
      return json({ total: alle.length, bearbeitet: teil.length, naechster: start + teil.length < alle.length ? start + teil.length : null, weg, verschoben, trocken: tr, liste });
    }
    return json({ error: 'aktion unbekannt' }, 400);
  } catch (e) { return json({ error: String((e as Error).message) }, 500); }
});
