// ============================================================================
// Einmal-Funktion Drive-Umbau Etappe 4/5 (2026-12-06): verschiebt die Kundenablage «01_Kundendaten / Projekte» in die neue Struktur
// nach dem Plan aus Etappe 3 (Tabellen drive_einheit, drive_einheit_k, drive_plan). Jeder Schritt steht in drive_umzug_log,
// damit «zurueck» alles rückgängig machen kann. Nichts wird endgültig gelöscht: alte Kundenordner kommen erst in den Papierkorb,
// wenn alle ihre echten Dateien umgezogen sind (übrig bleiben nur leere Vorlage-Ordner und mitkopierte Formular-PDFs).
// Zugang: Google-Verbindung des Firmenkontos (wie fotos). Aufruf nur mit Schlüssel (Header x-key = Secret DRIVE_BESTAND_KEY).
// Body: { aktion: 'umzug', ekeys: string[] }  → zieht die Einheiten nacheinander um, bis ~100 s; Antwort { fertig, offen }
//       { aktion: 'zurueck', ekey: string }   → macht eine Einheit rückgängig (Antwort { schritte, weiter })
// Nach dem Umbau wieder löschen.
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';
const FIRMENKONTO = 'mail@knechtgarten.ch';
const ROOT = '0AEZm9ALFx3sgUk9PVA';
const ORDNER = 'application/vnd.google-apps.folder';
const ZEIT = 100000, PARALLEL = 3;
// neue Kundenordner-Struktur (Entscheid 2026-12-06)
const STANDARD = ['01-Offerten', '02-Rechnungen', '03-Pläne', '04-Beispielfotos', '05-Baubewilligung', '06-Bepflanzung', '07-Pflege', '08-Notizen',
  '10-Lieferanten Bestellungen und Offerten', '11-Lieferanten Rechnungen', '12-Lieferanten Unterlagen und Merkblätter',
  '20-Fotos Situation vorher', '21-Fotos Bauablauf', '22-Fotos Fertiggestellt', '30-xxx', '31-xxx', '32-xxx'];
const VORAB: Record<string, string[]> = { '01-Offerten': ['Archiv'], '02-Rechnungen': ['Archiv'], '03-Pläne': ['Eingang Kunde, Architekt', 'Bestellskizzen', 'Archiv'] };
const AZ = '2 Kunden A–Z';

Deno.serve(async (req) => {
  try {
    const key = Deno.env.get('DRIVE_BESTAND_KEY');
    if (!key || req.headers.get('x-key') !== key) return json({ error: 'kein Zugang' }, 403);
    const body = await req.json().catch(() => ({}));
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const start = Date.now(), zeitUm = () => Date.now() - start > ZEIT;

    // Google-Zugang Firmenkonto
    const { data: fb } = await admin.from('benutzer').select('id').ilike('email', FIRMENKONTO).maybeSingle();
    const { data: gv } = fb ? await admin.from('google_verbindung').select('refresh_token').eq('benutzer_id', fb.id).maybeSingle() : { data: null };
    if (!gv) return json({ error: 'Firmenkonto nicht mit Google verbunden' }, 500);
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ refresh_token: gv.refresh_token, client_id: CLIENT_ID, client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!, grant_type: 'refresh_token' }) });
    const tok = await tr.json(); if (!tr.ok) return json({ error: 'Google: ' + (tok.error_description || tok.error) }, 500);

    // Drive-Aufruf mit Wiederholung bei Tempo-/Serverfehlern
    const gapi = async (pfad: string, init: RequestInit = {}): Promise<any> => {
      for (let v = 0; v < 6; v++) {
        const r = await fetch('https://www.googleapis.com/drive/v3/' + pfad, { ...init, headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json', ...(init.headers || {}) } });
        const t = await r.text();
        if (r.status === 429 || r.status >= 500 || (r.status === 403 && /rate|quota|limit/i.test(t))) { await new Promise((ok) => setTimeout(ok, 1000 * 2 ** v)); continue; }
        if (!r.ok) throw new Error(`Google ${r.status}: ${t.slice(0, 300)}`);
        return t ? JSON.parse(t) : {};
      }
      throw new Error('Google: zu viele Wiederholungen');
    };
    const patch = (id: string, q: string, b: unknown = {}) => gapi(`files/${id}?supportsAllDrives=true&fields=id,parents${q}`, { method: 'PATCH', body: JSON.stringify(b) });
    const kinder = async (id: string) => { const out: any[] = []; let t = '';
      do { const p = new URLSearchParams({ q: `'${id}' in parents and trashed=false`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'nextPageToken,files(id,name,mimeType)', pageSize: '1000' });
        if (t) p.set('pageToken', t); const d = await gapi('files?' + p); out.push(...(d.files || [])); t = d.nextPageToken || ''; } while (t);
      return out; };
    const log = async (r: Record<string, unknown>) => { const { error } = await admin.from('drive_umzug_log').insert(r); if (error) throw new Error('Protokoll: ' + error.message); };
    const parallel = async <T>(l: T[], f: (x: T) => Promise<void>) => { for (let i = 0; i < l.length; i += PARALLEL) await Promise.all(l.slice(i, i + PARALLEL).map(f)); };

    // ------------------------------------------------------------------ zurück
    if (body.aktion === 'zurueck') {
      const ekey = String(body.ekey || ''); if (!ekey) return json({ error: 'ekey fehlt' }, 400);
      const { data: l } = await admin.from('drive_umzug_log').select('*').eq('ekey', ekey).eq('zurueck', false).is('fehler', null).order('id', { ascending: false });
      let n = 0;
      for (const s of l || []) {
        if (zeitUm()) return json({ schritte: n, weiter: true });
        try {
          if (s.art === 'move') await patch(s.item, `&addParents=${s.von}&removeParents=${s.nach}`);
          else if (s.art === 'trash') await patch(s.item, '', { trashed: false });
          else if (s.art === 'create') await patch(s.item, '', { trashed: true });
          else if (s.art === 'ko') {
            const alt = JSON.parse(s.info || '{}');
            await admin.from('kunde_ordner').delete().eq('drive_id', s.item).in('kunde_id', alt.kunden || []);
            const { data: sich } = await admin.from('drive_ko_sicherung').select('zeile').eq('ekey', ekey);
            if ((sich || []).length) { const { error } = await admin.from('kunde_ordner').upsert(sich!.map((x: any) => x.zeile)); if (error) throw error; }
          }
        } catch (e) { await log({ ekey, art: 'zurueck-fehler', item: s.item, fehler: String((e as Error).message) }); }
        await admin.from('drive_umzug_log').update({ zurueck: true }).eq('id', s.id); n++;
      }
      await admin.from('drive_plan').update({ erledigt: false }).eq('ekey', ekey);
      await admin.from('drive_einheit').update({ status: 'zurueck' }).eq('ekey', ekey);
      await admin.from('drive_ziel').delete().like('schluessel', `k:${ekey}%`);
      await admin.from('drive_ko_sicherung').delete().eq('ekey', ekey);
      return json({ schritte: n, weiter: false });
    }

    // ------------------------------------------------------------------ wurzel (nur lesen): Ordner im Hauptverzeichnis mit Anzahl Dateien darunter
    if (body.aktion === 'wurzel') {
      const zaehle = async (id: string, tiefe: number): Promise<{ d: number; o: number; bsp: string[] }> => {
        const k = await kinder(id); let d = 0, o = 0; const bsp: string[] = [];
        for (const f of k) {
          if (f.mimeType === ORDNER) { o++; if (tiefe < 8) { const r = await zaehle(f.id, tiefe + 1); d += r.d; o += r.o; bsp.push(...r.bsp); } }
          else if (!/^desktop( \(\d\))?\.ini$/i.test(f.name)) { d++; bsp.push(f.name); }
        }
        return { d, o, bsp: bsp.slice(0, 5) };
      };
      const neu = ['15h7c3CrA_QSgkPmrlXxZTRpa9SYwG7On', '1MTG4v2D0Y1o-TtE-NElpjnJyBSTWtbfL', '1WGjJ7OcwYkhQTZe_sTajdl8OTG5NsdiP'];
      if (body.id && body.flach) return json((await kinder(String(body.id))).map((f: any) => ({ id: f.id, name: f.name, ordner: f.mimeType === ORDNER })));
      // leeren alten Jahresordner in den Papierkorb (nur wenn wirklich keine Datei mehr darin)
      if (body.id && body.weg) {
        if (![ROOT, ...neu].every((x) => x !== body.id)) return json({ error: 'nicht erlaubt' }, 400);
        const r = await zaehle(String(body.id), 1); if (r.d) return json({ error: 'nicht leer', ...r }, 400);
        await patch(String(body.id), '', { trashed: true }); await log({ ekey: 'aufraeumen', art: 'trash', item: String(body.id), info: 'leerer Jahresordner' });
        return json({ weg: true, ordner: r.o });
      }
      if (body.id) return json(await zaehle(String(body.id), 1));
      return json((await kinder(ROOT)).map((f: any) => ({ id: f.id, name: f.name, ordner: f.mimeType === ORDNER, neu: neu.includes(f.id) })));
    }

    if (body.aktion !== 'umzug' && body.aktion !== 'aufraeumen' && body.aktion !== 'archiv_fix') return json({ error: 'aktion unbekannt' }, 400);
    const ekeys: string[] = body.ekeys || [];
    const fertig: string[] = [], offen: string[] = [], fehler: any[] = [];
    const fail = async (ekey: string, msg: string) => { fehler.push({ ekey, fehler: msg }); await admin.from('drive_einheit').update({ status: 'fehler' }).eq('ekey', ekey); };

    // Zielordner (einmal anlegen, ID in drive_ziel merken; angelegte Ordner ins Protokoll)
    const ziel = async (schluessel: string, name: string, parent: string, ekey: string | null) => {
      const { data: z } = await admin.from('drive_ziel').select('drive_id').eq('schluessel', schluessel).maybeSingle();
      if (z) return z.drive_id as string;
      if (!ekey) { // Hauptordner: gibt es ihn schon (von Hand angelegt)?
        const p = new URLSearchParams({ q: `'${parent}' in parents and trashed=false and mimeType='${ORDNER}' and name='${name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'files(id)' });
        const f = (await gapi('files?' + p)).files || [];
        if (f.length) { await admin.from('drive_ziel').insert({ schluessel, drive_id: f[0].id }); return f[0].id as string; }
      }
      const o = await gapi('files?supportsAllDrives=true&fields=id', { method: 'POST', body: JSON.stringify({ name, mimeType: ORDNER, parents: [parent] }) });
      await log({ ekey, art: 'create', item: o.id, nach: parent, info: name });
      const { error } = await admin.from('drive_ziel').insert({ schluessel, drive_id: o.id }); if (error) throw new Error('drive_ziel: ' + error.message);
      return o.id as string;
    };
    // verschieben: zuerst mit dem bekannten Ordner, sonst aktuellen Ordner bei Google nachschauen
    const verschieben = async (ekey: string, item: string, von: string | null, nach: string, info: string) => {
      try { if (!von) throw new Error('kein Ordner'); await patch(item, `&addParents=${nach}&removeParents=${von}`); await log({ ekey, art: 'move', item, von, nach, info }); return true; }
      catch (_) {
        try {
          const f = await gapi(`files/${item}?supportsAllDrives=true&fields=parents,trashed`);
          const p = (f.parents || [])[0];
          if (p === nach) return true; // schon dort
          if (f.trashed) { await log({ ekey, art: 'skip', item, von: p, info: info + ' (im Papierkorb)' }); return true; }
          await patch(item, `&addParents=${nach}&removeParents=${p}`); await log({ ekey, art: 'move', item, von: p, nach, info }); return true;
        } catch (e) { await log({ ekey, art: 'move', item, von, nach, info, fehler: String((e as Error).message) }); return false; }
      }
    };

    // ------------------------------------------------------------------ aufräumen (2026-12-07): Reste in den alten Jahresordnern
    // lose Dateien direkt in einem Jahresordner → «9 Nicht zuordenbar › Lose aus Jahresordnern»; alte Ordner nur mit Vorlage-Formularen → Papierkorb
    if (body.aktion === 'aufraeumen') {
      const EK = 'aufraeumen', NEUN = '1WGjJ7OcwYkhQTZe_sTajdl8OTG5NsdiP';
      const JAHRE = ['1rf-_ies9nX60Z-uO1vMwPAWmyGaf9ay6', '1DTcDxtY5FCjXVul0UTO9EkAWpZ8qcPy3', '174SnJ1EDn7bFWF-JSQDsRB2uemZSwDFP'];
      const verschoben: string[] = [], weg: string[] = [], behalten: any[] = [];
      const jahre = [...JAHRE.map((id) => ({ id, name: '' })), ...(await kinder('1ruE1fsd88Ze4i8v8MozTV5H2j65mO22e')).filter((f) => f.mimeType === ORDNER)];
      let loseId = '';
      for (const j of jahre) for (const f of await kinder(j.id)) {
        if (f.mimeType === ORDNER || /^desktop( \(\d\))?\.ini$/i.test(f.name)) continue;
        if (!loseId) loseId = await ziel('h:9|Lose aus Jahresordnern', 'Lose aus Jahresordnern', NEUN, null);
        if (await verschieben(EK, f.id, j.id, loseId, 'lose ' + f.name)) verschoben.push(f.name);
      }
      // alte Ordner ohne echte Dateien, die noch nicht im Papierkorb sind
      const alleSeiten = async (q: () => any) => { const out: any[] = []; for (let i = 0; ; i += 1000) { const { data } = await q().range(i, i + 999); out.push(...(data || [])); if (!data || data.length < 1000) break; } return out; };
      const tr = new Set((await alleSeiten(() => admin.from('drive_umzug_log').select('item').eq('art', 'trash').eq('zurueck', false))).map((x: any) => x.item));
      const leer = (await alleSeiten(() => admin.from('drive_kordner').select('id,name,jahr').eq('echte', 0))).filter((o: any) => !tr.has(o.id));
      let offen = 0;
      for (const o of leer) {
        if (zeitUm()) { offen++; continue; }
        const { data: vz } = await admin.from('drive_zuord').select('id').eq('kordner', o.id).eq('vorlage', true).limit(10000);
        const vorlage = new Set((vz || []).map((x: any) => x.id)); const echt: string[] = [];
        const suchen = async (id: string, t: number) => { for (const f of await kinder(id)) {
          if (f.mimeType === ORDNER) { if (t < 6) await suchen(f.id, t + 1); }
          else if (!vorlage.has(f.id) && !/^desktop( \(\d\))?\.ini$/i.test(f.name)) echt.push(f.name); } };
        try {
          const g = await gapi(`files/${o.id}?supportsAllDrives=true&fields=trashed`);
          if (g.trashed) { await log({ ekey: EK, art: 'trash', item: o.id, info: `${o.name} ${o.jahr || ''} (war schon im Papierkorb)` }); continue; }
          await suchen(o.id, 1);
          if (echt.length) { behalten.push({ name: `${o.name} ${o.jahr || ''}`.trim(), dateien: echt.slice(0, 5) }); await log({ ekey: EK, art: 'trash', item: o.id, info: o.name, fehler: 'behalten: echte Dateien ' + echt.slice(0, 5).join('; ') }); tr.add(o.id); continue; }
          const { data: ko } = await admin.from('kunde_ordner').select('*').eq('drive_id', o.id);
          if ((ko || []).length) { const { error } = await admin.from('drive_ko_sicherung').insert(ko!.map((x: any) => ({ ekey: EK, zeile: x }))); if (error) throw new Error('Sicherung: ' + error.message);
            await admin.from('kunde_ordner').delete().eq('drive_id', o.id); }
          await patch(o.id, '', { trashed: true }); await log({ ekey: EK, art: 'trash', item: o.id, info: `${o.name} ${o.jahr || ''}`.trim() }); weg.push(o.name);
        } catch (e) { behalten.push({ name: o.name, fehler: String((e as Error).message) }); await log({ ekey: EK, art: 'trash', item: o.id, info: o.name, fehler: String((e as Error).message) }); }
      }
      return json({ verschoben, papierkorb: weg.length, behalten, offen });
    }

    // ------------------------------------------------------------------ archiv_fix (2026-12-07): neustes Jahr lag fälschlich in «…/Archiv» (Kunden mit Ordner ohne Jahr)
    // Liste in drive_fix (item, ekey, unter, erledigt); verschiebt aus k:ekey|unter|Archiv nach k:ekey|unter
    if (body.aktion === 'archiv_fix') {
      const { data: l } = await admin.from('drive_fix').select('item,ekey,unter').eq('erledigt', false).limit(2000);
      const zid: Record<string, string> = {};
      const holen = async (s: string) => { if (!(s in zid)) { const { data } = await admin.from('drive_ziel').select('drive_id').eq('schluessel', s).maybeSingle(); zid[s] = data?.drive_id || ''; } return zid[s]; };
      let ok = 0, nein = 0;
      for (let i = 0; i < (l || []).length; i += 30) {
        if (zeitUm()) break;
        const teil = l!.slice(i, i + 30), fertigIds: string[] = [];
        for (const f of teil) { await holen(`k:${f.ekey}|${f.unter}|Archiv`); await holen(`k:${f.ekey}|${f.unter}`); }
        await parallel(teil, async (f: any) => {
          const von = zid[`k:${f.ekey}|${f.unter}|Archiv`], nach = zid[`k:${f.ekey}|${f.unter}`];
          if (!von || !nach) { nein++; return; }
          if (await verschieben(f.ekey, f.item, von, nach, `Archiv-Korrektur → ${f.unter}`)) { fertigIds.push(f.item); ok++; } else nein++;
        });
        if (fertigIds.length) await admin.from('drive_fix').update({ erledigt: true }).in('item', fertigIds);
      }
      const { count } = await admin.from('drive_fix').select('item', { count: 'exact', head: true }).eq('erledigt', false);
      return json({ ok, nein, offen: count });
    }

    for (const ekey of ekeys) {
      if (zeitUm()) { offen.push(ekey); continue; }
      try {
        const { data: e } = await admin.from('drive_einheit').select('*').eq('ekey', ekey).maybeSingle();
        if (!e) { fehler.push({ ekey, fehler: 'Einheit fehlt' }); continue; }
        if (e.manuell) { fehler.push({ ekey, fehler: 'manuell (Wegmüller) – wird von Hand gemacht' }); continue; }
        if (e.status === 'fertig') { fertig.push(ekey); continue; }
        await admin.from('drive_einheit').update({ status: 'laeuft' }).eq('ekey', ekey);
        const haupt = await ziel('h:' + e.haupt, e.haupt, ROOT, null);
        const kid = await ziel('k:' + ekey, e.neuname, haupt, ekey);
        const unter = async (u: string, archiv = false) => {
          const uid = await ziel(`k:${ekey}|${u}`, u, kid, ekey);
          return archiv ? ziel(`k:${ekey}|${u}|Archiv`, 'Archiv', uid, ekey) : uid;
        };
        if (e.haupt === AZ) await Promise.all(STANDARD.map(async (u) => { const uid = await unter(u); await Promise.all((VORAB[u] || []).map((v) => ziel(`k:${ekey}|${u}|${v}`, v, uid, ekey))); }));

        // Plan-Elemente dieser Einheit (mit bisherigem Ordner aus der Bestandsaufnahme)
        const { data: plan } = await admin.from('drive_plan').select('item,unter,archiv,quelle,sub').eq('ekey', ekey).eq('erledigt', false).limit(5000);
        const ids = (plan || []).map((p: any) => p.item), parent: Record<string, string> = {};
        for (let i = 0; i < ids.length; i += 150) { const { data: b } = await admin.from('drive_bestand').select('id,parent').in('id', ids.slice(i, i + 150)); (b || []).forEach((x: any) => parent[x.id] = x.parent); }
        // Zielordner zuerst nacheinander anlegen, dann parallel verschieben
        const zielId: Record<string, string> = {};
        for (const p of plan || []) { const k = p.unter + (p.archiv ? '|A' : ''); if (!zielId[k]) zielId[k] = await unter(p.unter, p.archiv); }
        let abgebrochen = false;
        for (let i = 0; i < (plan || []).length; i += 30) {
          if (zeitUm()) { abgebrochen = true; break; }
          const teil = plan!.slice(i, i + 30), ok: string[] = [];
          await parallel(teil, async (p: any) => { if (await verschieben(ekey, p.item, parent[p.item] || null, zielId[p.unter + (p.archiv ? '|A' : '')], `${p.quelle}${p.sub ? ' › ' + p.sub : ''} → ${p.unter}${p.archiv ? '/Archiv' : ''}`)) ok.push(p.item); });
          if (ok.length) await admin.from('drive_plan').update({ erledigt: true }).in('item', ok);
        }
        if (abgebrochen) { offen.push(ekey); continue; }
        const { count: rest } = await admin.from('drive_plan').select('item', { count: 'exact', head: true }).eq('ekey', ekey).eq('erledigt', false);
        if (rest) { await fail(ekey, `${rest} Elemente nicht verschoben (siehe Protokoll)`); continue; }

        // Kunden dieser Einheit (inkl. zusammengelegte Doppel-Kontakte)
        let kunden: string[] = [];
        if (e.art === 'kunde' && e.kunde_id) { const { data: d } = await admin.from('drive_doppelt').select('kunde_id').eq('haupt_id', e.kunde_id); kunden = [e.kunde_id, ...(d || []).map((x: any) => x.kunde_id)]; }
        const { data: ko } = kunden.length ? await admin.from('kunde_ordner').select('*').in('kunde_id', kunden) : { data: [] as any[] };
        // alte Kundenordner: aus dem Plan + leere (nur Vorlage) desselben Kunden
        const { data: ek } = await admin.from('drive_einheit_k').select('kordner').eq('ekey', ekey);
        const alt = new Set<string>((ek || []).map((x: any) => x.kordner));
        if (kunden.length) {
          const { data: leer } = await admin.from('drive_kordner').select('id').eq('echte', 0).in('kunde_id', kunden); (leer || []).forEach((x: any) => alt.add(x.id));
          const koIds = (ko || []).map((x: any) => x.drive_id);
          if (koIds.length) { const { data: l2 } = await admin.from('drive_kordner').select('id').eq('echte', 0).in('id', koIds); (l2 || []).forEach((x: any) => alt.add(x.id)); }
        }
        // Rest prüfen: was im alten Ordner noch an echten Dateien liegt (z. B. seit der Bestandsaufnahme neu), kommt in 08-Notizen › «Aus altem Ordner …»
        for (const o of alt) {
          const { data: vz } = await admin.from('drive_zuord').select('id').eq('kordner', o).eq('vorlage', true).limit(10000);
          const vorlage = new Set((vz || []).map((x: any) => x.id));
          let { data: kn } = await admin.from('drive_kordner').select('name,jahr').eq('id', o).maybeSingle();
          const restDateien: { id: string; von: string; name: string }[] = [];
          const suchen = async (id: string, tiefe: number) => { for (const f of await kinder(id)) {
            if (f.mimeType === ORDNER) { if (tiefe < 6) await suchen(f.id, tiefe + 1); }
            else if (!vorlage.has(f.id) && !/^desktop( \(\d\))?\.ini$/i.test(f.name)) restDateien.push({ id: f.id, von: id, name: f.name }); } };
          await suchen(o, 1);
          if (restDateien.length) {
            const rid = await ziel(`k:${ekey}|08-Notizen|rest:${o}`, `Aus altem Ordner ${kn?.name || ''} ${kn?.jahr || ''}`.trim(), await unter('08-Notizen'), ekey);
            let alleOk = true; await parallel(restDateien, async (f) => { if (!(await verschieben(ekey, f.id, f.von, rid, 'Rest ' + f.name))) alleOk = false; });
            if (!alleOk) { await fail(ekey, 'Rest-Dateien nicht alle verschoben, alter Ordner bleibt'); throw new Error('stop'); }
          }
          await patch(o, '', { trashed: true }); await log({ ekey, art: 'trash', item: o, info: `${kn?.name || ''} ${kn?.jahr || ''}`.trim() });
        }
        // Verknüpfung im Tool: alte Jahresordner → neuer Kundenordner (ohne Jahr); alte Zeilen gesichert
        if (kunden.length) {
          const weg = (ko || []).filter((x: any) => alt.has(x.drive_id));
          if (weg.length) { const { error } = await admin.from('drive_ko_sicherung').insert(weg.map((x: any) => ({ ekey, zeile: x }))); if (error) throw new Error('Sicherung: ' + error.message);
            await admin.from('kunde_ordner').delete().in('id', weg.map((x: any) => x.id)); }
          const { error } = await admin.from('kunde_ordner').upsert(kunden.map((k) => ({ kunde_id: k, jahr: null, drive_id: kid, name: e.neuname })), { onConflict: 'kunde_id,drive_id' });
          if (error) throw new Error('kunde_ordner: ' + error.message);
          await log({ ekey, art: 'ko', item: kid, info: JSON.stringify({ kunden, alt: weg.length }) });
        }
        await admin.from('drive_einheit').update({ status: 'fertig' }).eq('ekey', ekey);
        fertig.push(ekey);
      } catch (err) { if ((err as Error).message !== 'stop') await fail(ekey, String((err as Error).message)); await log({ ekey, art: 'fehler', fehler: String((err as Error).message) }).catch(() => {}); }
    }
    return json({ fertig, offen, fehler, sekunden: Math.round((Date.now() - start) / 1000) });
  } catch (e) { return json({ error: String((e as Error).message) }, 500); }
});
