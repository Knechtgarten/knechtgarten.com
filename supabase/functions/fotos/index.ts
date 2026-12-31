// ============================================================================
// Fotos Baustelle (Handy der Mitarbeiter): Fotos in den Kundenordner im Google Drive ablegen,
// Unterordner nach Kategorie: vorher → «20-Fotos Situation vorher», bau → «21-Fotos Bauablauf», fertig → «22-Fotos Fertiggestellt» (zeitpunkt, 2026-12-31).
// Die Kachel «Fotos» beim Kunden (pflege_foto) füllt das Handy selber, hier geht es nur ums Drive. Ordner: aktuelles Jahr → Stammordner (aktiv/inaktiv) → neuster Jahresordner; nie neu anlegen.
// Ohne Ordner: Warteordner «_Fotos ohne Kundenordner» + Pendenz an den Zuständigen; { aktion: 'nachliefern', kunde_id } sortiert sie später ein (2026-11-29).
// Die Mitarbeiter brauchen keinen eigenen Google-Zugang: abgelegt wird über die Google-Verbindung
// des Firmenkontos (mail@knechtgarten.ch, Refresh-Token in google_verbindung, wie in doku-google).
// Aktionen:
//   { aktion: 'ziele', lat?, lon? }        → Einsätze heute (Planer) mit Distanz zum Standort
//   { aktion: 'suche', q }                  → Kunden suchen (Name, Ort, Strasse)
//   { aktion: 'vorbereiten', kunde_id, dateien: [{ name, typ, groesse, zeitpunkt }], origin }
//        → Ordner einmal suchen/anlegen, pro Foto eine Upload-Sitzung bei Google; das Handy lädt die Bytes
//          direkt dorthin (schnell, parallel, kein base64 über den Server). Die Sitzung erlaubt nur genau diese Datei.
//   { aktion: 'erfasst', kunde_id, ordner_id, dateien: [{ id, name }], lat?, lon? } → in foto_ablage festhalten
//   { aktion: 'hochladen', kunde_id, dateiname, typ, daten (base64), lat?, lon? } → alter Weg (Warteschlange ohne Netz)
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';
const FIRMENKONTO = 'mail@knechtgarten.ch';
const ROOT = '0AEZm9ALFx3sgUk9PVA', VORLAGE = '12hH-QP2_RZ559nmmxG_ZsKCrazUh6pon', ORDNER = 'application/vnd.google-apps.folder';
const WARTE = '_Fotos ohne Kundenordner', TESTORDNER = '_Testfotos (wird am 10. Januar gelöscht)';
const zpOk = (z: unknown) => ['vorher', 'bau', 'fertig'].includes(String(z)) ? String(z) : 'bau';   // ältere Aufrufe ohne Kategorie = Bauablauf
const KFELDER = 'id,name,vorname,nachname,firma,strasse,plz,ort,geo_lat,geo_lon';

const tagZh = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(d);   // YYYY-MM-DD
const distanz = (a: number, b: number, c: number, d: number) => { const R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r;
  const h = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const ortOhnePlz = (o: string) => String(o || '').replace(/^\d{4}\s*/, '').trim();
const kName = (k: any) => k.name || [k.vorname, k.nachname].filter(Boolean).join(' ') || k.firma || 'Kunde';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const nutzer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: { user } } = await nutzer.auth.getUser();
    if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: ich } = await admin.from('benutzer').select('id,anzeigename,email,rolle,aktiv').eq('id', user.id).maybeSingle();
    if (!ich?.rolle || ich.aktiv === false) return json({ error: 'Konto nicht freigeschaltet.' }, 403);
    const body = await req.json();
    // Objektordner (2026-12-11): Ziel «kunde_id|objekt_id» → Fotos in den Ordner des Objekts (Handy kennt nur eine ID pro Ziel)
    if (String(body.kunde_id || '').includes('|')) { const [kid, oid] = String(body.kunde_id).split('|'); body.kunde_id = kid; body.objekt_id = oid; }

    // Koordinaten eines Kunden (geo.admin), einmal gemerkt
    const koordinaten = async (k: any) => {
      if (k.geo_lat && k.geo_lon) return k;
      const adr = [k.strasse, [k.plz, ortOhnePlz(k.ort)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      if (!k.strasse || !adr) return k;
      try {
        const a = (await (await fetch(`https://api3.geo.admin.ch/rest/services/api/SearchServer?type=locations&origins=address&sr=2056&limit=1&searchText=${encodeURIComponent(adr)}`)).json()).results?.[0]?.attrs;
        if (a) { k.geo_lat = a.lat; k.geo_lon = a.lon; await admin.from('kunde').update({ geo_lat: a.lat, geo_lon: a.lon, geo_stand: new Date().toISOString() }).eq('id', k.id); }
      } catch (_) { /* ohne Koordinaten weiter */ }
      return k;
    };
    // Objekte mit eigenem Ordner als weitere Ziele direkt nach ihrem Kunden (Distanz zum Objekt)
    const mitObjekten = async (liste: any[], lat?: number, lon?: number) => {
      const kids = [...new Set(liste.map(z => z.kunde_id))]; if (!kids.length) return liste;
      const { data: ko } = await admin.from('kunde_ordner').select('kunde_id,objekt_id').in('kunde_id', kids).not('objekt_id', 'is', null);
      if (!ko?.length) return liste;
      const { data: obs } = await admin.from('kunde_objekt').select('id,kunde_id,name,strasse,plz,ort,lat,lon,inaktiv').in('id', ko.map((x: any) => x.objekt_id));
      const out: any[] = [];
      for (const z of liste) { out.push(z);
        for (const o of (obs || []).filter((o: any) => o.kunde_id === z.kunde_id && !o.inaktiv)) {
          const wo = [o.strasse || o.name, ortOhnePlz(o.ort)].filter(Boolean).join(', ');
          out.push({ kunde_id: `${z.kunde_id}|${o.id}`, name: `${String(z.name).split(',')[0]} · Objekt ${wo}`, adresse: [o.strasse, [o.plz, ortOhnePlz(o.ort)].filter(Boolean).join(' ')].filter(Boolean).join(', '),
            info: z.info, distanz: lat && lon && o.lat && o.lon ? Math.round(distanz(lat, lon, Number(o.lat), Number(o.lon))) : null }); } }
      return out;
    };
    const ziel = (k: any, info: string, lat?: number, lon?: number) => ({ kunde_id: k.id, name: [kName(k), ortOhnePlz(k.ort)].filter(Boolean).join(', '),
      adresse: [k.strasse, [k.plz, ortOhnePlz(k.ort)].filter(Boolean).join(' ')].filter(Boolean).join(', '), info,
      distanz: lat && lon && k.geo_lat && k.geo_lon ? Math.round(distanz(lat, lon, k.geo_lat, k.geo_lon)) : null });

    if (body.aktion === 'ziele') {
      const lat = Number(body.lat) || 0, lon = Number(body.lon) || 0, heute = tagZh(new Date());
      const { data: pers } = await admin.from('planer_person').select('id').eq('benutzer_id', user.id);
      const ids = (pers || []).map((p: any) => p.id);
      let einsaetze: any[] = [];
      if (ids.length) {
        const von = new Date(Date.now() - 36 * 3600e3).toISOString(), bis = new Date(Date.now() + 36 * 3600e3).toISOString();
        const { data } = await admin.from('planer_einsatz').select('id,kunde_id,titel,beginn,ende,person_id,mit_person_id')
          .not('kunde_id', 'is', null).lt('beginn', bis).gt('ende', von).or(`person_id.in.(${ids.join(',')}),mit_person_id.in.(${ids.join(',')})`);
        einsaetze = (data || []).filter((e: any) => tagZh(new Date(e.beginn)) <= heute && tagZh(new Date(new Date(e.ende).getTime() - 1)) >= heute);
      }
      const kids = [...new Set(einsaetze.map(e => e.kunde_id))];
      const { data: ks } = kids.length ? await admin.from('kunde').select(KFELDER).in('id', kids) : { data: [] };
      const liste = await Promise.all((ks || []).map(async (k: any) => { await koordinaten(k); const e = einsaetze.find(x => x.kunde_id === k.id);
        return ziel(k, 'Einsatz heute' + (e?.titel ? ' · ' + e.titel : ''), lat, lon); }));
      // Zweiter Weg: Adressen der Gebäude um den Standort (Gebäuderegister des Bundes) → Kunde mit dieser Adresse
      if (lat && lon) {
        try {
          const d = 0.002, u = `https://api3.geo.admin.ch/rest/services/api/MapServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:ch.bfs.gebaeude_wohnungs_register&tolerance=250&returnGeometry=true&geometryFormat=geojson&imageDisplay=1000,1000,96&mapExtent=${lon - d},${lat - d},${lon + d},${lat + d}&lang=de`;
          const geb = ((await (await fetch(u)).json()).results || []).map((r: any) => ({ str: (r.properties.strname || [])[0], nr: r.properties.deinr, plz: r.properties.dplz4,
            m: Math.round(distanz(lat, lon, r.geometry.coordinates[1], r.geometry.coordinates[0])) })).filter((g: any) => g.str && g.nr && g.m <= 150).sort((a: any, b: any) => a.m - b.m).slice(0, 12);
          for (const g of geb) {
            const { data: tr } = await admin.from('kunde').select(KFELDER).ilike('strasse', `${g.str} ${g.nr}%`).or(`plz.eq.${g.plz},ort.ilike.${g.plz}%`).limit(3);
            for (const k of tr || []) if (!liste.some(z => z.kunde_id === k.id)) liste.push({ ...ziel(k, 'Adresse in der Nähe'), distanz: g.m });
          }
        } catch (_) { /* Gebäuderegister nicht erreichbar: nur Einsätze */ }
      }
      liste.splice(0, liste.length, ...(await mitObjekten(liste, lat, lon).catch(() => liste)));
      liste.sort((a, b) => (a.distanz ?? 9e9) - (b.distanz ?? 9e9));
      return json({ ziele: liste, naechste: liste[0] && liste[0].distanz != null && liste[0].distanz <= 150 ? liste[0].kunde_id : null });
    }

    if (body.aktion === 'suche') {
      // jedes Wort muss irgendwo vorkommen (Name, Ort, Strasse); gesucht wird mit dem längsten Wort, gefiltert mit allen
      const woerter = String(body.q || '').replace(/[,()%*.]/g, ' ').toLowerCase().split(/\s+/).filter(w => w.length >= 2);
      if (!woerter.length) return json({ ziele: [] });
      const w = [...woerter].sort((a, b) => b.length - a.length)[0];
      const { data } = await admin.from('kunde').select(KFELDER).or(`name.ilike.%${w}%,nachname.ilike.%${w}%,vorname.ilike.%${w}%,firma.ilike.%${w}%,ort.ilike.%${w}%,strasse.ilike.%${w}%`).limit(200);
      const treffer = (data || []).filter((k: any) => { const t = [k.name, k.vorname, k.nachname, k.firma, k.ort, k.strasse, k.plz].join(' ').toLowerCase(); return woerter.every(x => t.includes(x)); }).slice(0, 12);
      return json({ ziele: await mitObjekten(treffer.map((k: any) => ziel(k, ''))).catch(() => treffer.map((k: any) => ziel(k, ''))) });
    }

    // Kein Kundenordner: eine Pendenz «Ordner fehlt» an den Zuständigen (nur eine offene pro Kunde, 2026-11-29)
    // Wer: Projektleiter des Einsatzes heute → Zuständige Pflege → Ersteller der neusten Offerte → Projektleiter des neusten Einsatzes → Büro-Board
    const PZ_TITEL = 'Ordner fehlt: ';
    const pendenzOrdnerFehlt = async (kundeId: string, anzahl: number) => {
      const { data: offen } = await admin.from('pendenz').select('id').eq('kunde_id', kundeId).eq('erledigt', false).like('titel', PZ_TITEL + '%').limit(1);
      if ((offen || []).length) return;
      const { data: k } = await admin.from('kunde').select(KFELDER).eq('id', kundeId).maybeSingle();
      const name = k ? [kName(k), ortOhnePlz(k.ort)].filter(Boolean).join(', ') : 'Kunde', heute = tagZh(new Date());
      const mitLogin = async (ids: (string | null)[]) => { const l = ids.filter(Boolean) as string[]; if (!l.length) return null;
        const { data } = await admin.from('benutzer').select('id').in('id', l).eq('aktiv', true).not('rolle', 'is', null).or('ist_platzhalter.is.null,ist_platzhalter.eq.false');
        return l.find(i => (data || []).some((b: any) => b.id === i)) || null; };
      const { data: es } = await admin.from('planer_einsatz').select('projektleiter_id,beginn,ende').eq('kunde_id', kundeId).not('projektleiter_id', 'is', null).order('beginn', { ascending: false }).limit(20);
      const eHeute = (es || []).filter((x: any) => tagZh(new Date(x.beginn)) <= heute && tagZh(new Date(new Date(x.ende).getTime() - 1)) >= heute).map((x: any) => x.projektleiter_id);
      const { data: kat } = await admin.from('pflege_kunde_kategorie').select('id').eq('kunde_id', kundeId);
      const { data: zu } = (kat || []).length ? await admin.from('pflege_kunde_kategorie_zustaendig').select('benutzer_id').in('kunde_kategorie_id', kat!.map((x: any) => x.id)) : { data: [] };
      const { data: of } = await admin.from('offerte').select('erstellt_von').eq('kunde_id', kundeId).order('erstellt_am', { ascending: false }).limit(1);
      const pl = await mitLogin(eHeute) || await mitLogin((zu || []).map((x: any) => x.benutzer_id)) || await mitLogin((of || []).map((x: any) => x.erstellt_von)) || await mitLogin((es || []).map((x: any) => x.projektleiter_id));
      let liste: string | null = null, heuteListe = false;
      if (pl) { const { data: b } = await admin.from('pendenz_board').select('id').eq('typ', 'person').eq('besitzer_id', pl).maybeSingle();
        if (b) { const { data: l } = await admin.from('pendenz_liste').select('id').eq('board_id', b.id).eq('art_id', 'team').limit(1).maybeSingle(); if (l) { liste = l.id; heuteListe = true; } } }
      if (!liste) { const { data: b } = await admin.from('pendenz_board').select('id').eq('typ', 'gemeinsam').eq('mail_kuerzel', 'buero').maybeSingle();
        if (b) { const { data: ls } = await admin.from('pendenz_liste').select('id,art_id').eq('board_id', b.id); liste = ((ls || []).find((l: any) => l.art_id === 'sammel') || (ls || []).find((l: any) => l.art_id === 'unsortiert') || (ls || [])[0] || {}).id || null; } }
      if (!liste) return;
      await admin.from('pendenz').insert({ liste_id: liste, titel: `${PZ_TITEL}${name} – Fotos warten`, kunde_id: kundeId, herkunft: 'handy', erstellt_von: user.id, sortierung: Date.now() / 1000,
        ...(heuteListe ? { zeit: 1, zeit_sortierung: Date.now() / 1000 } : {}),
        notiz: `<p>${anzahl} Foto${anzahl === 1 ? '' : 's'} vom Handy (${ich.anzeigename || 'Mitarbeiter'}) warten im Drive-Ordner «${WARTE}», weil dieser Kunde noch keinen Kundenordner hat.</p><p>Ordner anlegen oder verknüpfen: Kontakte › Kunde › Ordner. Danach werden die Fotos automatisch einsortiert und diese Pendenz erledigt sich.</p>` });
    };

    if (body.aktion === 'erfasst') {
      const rows = (body.dateien || []).filter((d: any) => d && d.id).map((d: any) => ({ benutzer_id: user.id, kunde_id: body.kunde_id, drive_datei_id: d.id, dateiname: d.name,
        ordner_id: d.ordner_id || body.ordner_id, zeitpunkt: zpOk(d.zeitpunkt), lat: Number(body.lat) || null, lon: Number(body.lon) || null, wartend: !!body.wartend }));
      if (rows.length) await admin.from('foto_ablage').insert(rows);
      if (rows.length && body.wartend) await pendenzOrdnerFehlt(body.kunde_id, rows.length).catch(() => {});
      return json({ ok: true });
    }

    if (body.aktion === 'hochladen' || body.aktion === 'vorbereiten' || body.aktion === 'nachliefern') {
      const { data: k } = await admin.from('kunde').select(KFELDER + ',kundennummer').eq('id', body.kunde_id).maybeSingle();
      if (!k) return json({ error: 'Kunde nicht gefunden.' }, 404);
      // Zugang des Firmenkontos
      const secret = Deno.env.get('GOOGLE_CLIENT_SECRET'); if (!secret) return json({ error: 'GOOGLE_CLIENT_SECRET fehlt.' }, 500);
      const { data: fb } = await admin.from('benutzer').select('id').ilike('email', FIRMENKONTO).maybeSingle();
      const { data: gv } = fb ? await admin.from('google_verbindung').select('refresh_token').eq('benutzer_id', fb.id).maybeSingle() : { data: null };
      if (!gv) return json({ error: 'Das Firmenkonto ist nicht mit Google verbunden (Büro: Doku-Tools › Google verbinden).' }, 500);
      const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ refresh_token: gv.refresh_token, client_id: CLIENT_ID, client_secret: secret, grant_type: 'refresh_token' }) });
      const tok = await tr.json(); if (!tr.ok) return json({ error: 'Google-Zugang: ' + (tok.error_description || tok.error) }, 500);
      const gapi = async (pfad: string, opt: any = {}) => { const r = await fetch((pfad.startsWith('http') ? '' : 'https://www.googleapis.com/drive/v3/') + pfad,
        { ...opt, headers: { Authorization: 'Bearer ' + tok.access_token, ...(opt.headers || {}) } }); const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error('Google Drive: ' + (d?.error?.message || r.status)); return d; };
      const kinder = async (id: string) => { const out: any[] = []; let t = '';
        do { const p = new URLSearchParams({ q: `'${id}' in parents and trashed=false and mimeType='${ORDNER}'`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'nextPageToken,files(id,name)', pageSize: '1000' });
          if (t) p.set('pageToken', t); const d = await gapi('files?' + p); out.push(...(d.files || [])); t = d.nextPageToken || ''; } while (t);
        return out; };
      const neu = (name: string, parent: string) => gapi('files?supportsAllDrives=true&fields=id,name', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: ORDNER, parents: [parent] }) });
      // Vorlage: Struktur einmal lesen (Ebenen gleichzeitig), dann alle Ordner einer Ebene gleichzeitig anlegen
      const lesen = async (id: string): Promise<any[]> => Promise.all((await kinder(id)).map(async (c: any) => ({ name: c.name, kinder: await lesen(c.id) })));
      const anlegen = (knoten: any[], parent: string): Promise<any> => Promise.all(knoten.map(async (k: any) => { const o = await neu(k.name, parent); await anlegen(k.kinder, o.id); }));
      const kopieren = async (q: string, parent: string, name: string): Promise<any> => { const [n, baum] = await Promise.all([neu(name, parent), lesen(q)]); await anlegen(baum, n.id); return n; };
      // Welcher Ordner (2026-11-29): 1. Kundenordner des aktuellen Jahres, 2. Stammordner ohne Jahr (Kunden aktiv/inaktiv), 3. neuster ältere Jahresordner.
      // Fotos legen NIE selbst einen Kundenordner an. Ohne Ordner: Warteordner «_Fotos ohne Kundenordner › Kunde» + Pendenz; nachliefern, sobald verknüpft.
      const jahr = new Date().getFullYear();
      const { data: alle } = await admin.from('kunde_ordner').select('*').eq('kunde_id', k.id).is('objekt_id', null); // Objektordner nicht (2026-12-11)
      const { data: oko } = body.objekt_id ? await admin.from('kunde_ordner').select('*').eq('kunde_id', k.id).eq('objekt_id', String(body.objekt_id)).limit(1) : { data: [] };
      const ko = (oko || [])[0] || (alle || []).find((o: any) => o.jahr === jahr) || (alle || []).find((o: any) => o.jahr == null)
        || (alle || []).filter((o: any) => o.jahr).sort((a: any, b: any) => b.jahr - a.jahr)[0] || null;
      const fotoOrdner = async (koId: string, zp = 'bau') => { const unter = await kinder(koId);
        if (zp === 'vorher') return unter.find(f => /^20\b.*foto/i.test(f.name)) || unter.find(f => /foto.*vorher/i.test(f.name)) || await neu('20-Fotos Situation vorher', koId);
        if (zp === 'fertig') return unter.find(f => /^22\b.*foto/i.test(f.name)) || unter.find(f => /foto.*(fertig|schluss)/i.test(f.name)) || await neu('22-Fotos Fertiggestellt', koId);
        // neue Struktur (Drive-Umbau 2026-12): «21-Fotos Bauablauf»; alte Jahresordner: «22-Fotos-Bauablauf und Schluss» (neu ist 22 = Fertiggestellt)
        return unter.find(f => /^21\b/.test(f.name)) || unter.find(f => /bauablauf/i.test(f.name)) || unter.find(f => /^22\b/.test(f.name)) || unter.find(f => /^fotos?\b/i.test(f.name)) || await neu('21-Fotos Bauablauf', koId); };
      // Wartende Fotos dieses Kunden in den richtigen Ordner verschieben, Warteordner aufräumen, Pendenz erledigen
      const nachliefern = async (koId: string) => {
        const { data: w } = await admin.from('foto_ablage').select('id,drive_datei_id,ordner_id,zeitpunkt').eq('kunde_id', k.id).eq('wartend', true);
        const ziele: Record<string, string> = {}; for (const z of new Set((w || []).map((f: any) => f.zeitpunkt))) ziele[z as string] = (await fotoOrdner(koId, z as string)).id;
        let n = 0; const alteOrdner = new Set<string>();
        for (const f of w || []) { const zielId = ziele[f.zeitpunkt];
          try { await gapi(`files/${f.drive_datei_id}?supportsAllDrives=true&addParents=${zielId}&removeParents=${f.ordner_id}&fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' }); n++; }
          catch (_) { /* Datei weg oder schon verschoben */ }
          await admin.from('foto_ablage').update({ wartend: false, ordner_id: zielId }).eq('id', f.id); if (f.ordner_id) alteOrdner.add(f.ordner_id);
        }
        for (const o of alteOrdner) { try { const p = new URLSearchParams({ q: `'${o}' in parents and trashed=false`, corpora: 'drive', driveId: ROOT, includeItemsFromAllDrives: 'true', supportsAllDrives: 'true', fields: 'files(id)', pageSize: '1' });
          if (!((await gapi('files?' + p)).files || []).length) await gapi(`files/${o}?supportsAllDrives=true`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }); } catch (_) {} }
        if ((w || []).length) await admin.from('pendenz').update({ erledigt: true, erledigt_am: new Date().toISOString() }).eq('kunde_id', k.id).eq('erledigt', false).like('titel', PZ_TITEL + '%');
        return n;
      };
      if (body.aktion === 'nachliefern') {
        if (!ko) return json({ ok: true, verschoben: 0, ordner: null });
        return json({ ok: true, verschoben: await nachliefern(ko.drive_id) });
      }
      let u: any, ordnerText: string, wartend = false; const zps = [...new Set<string>(body.aktion === 'vorbereiten' ? (body.dateien || []).map((f: any) => zpOk(f.zeitpunkt)) : [zpOk(body.zeitpunkt)])], jeZp: Record<string, any> = {};
      // Testphase (bis 10.1.2027): Fotos von allen ausser Büro landen im Testordner, nie beim Kunden; testphase-ende räumt ihn weg
      const { data: tEnde } = await admin.rpc('testphase_ende');
      if (tEnde && Date.now() < new Date(tEnde).getTime() && !['admin', 'buero_team'].includes(ich.rolle)) {
        u = (await kinder(ROOT)).find(f => f.name === TESTORDNER) || await neu(TESTORDNER, ROOT); ordnerText = 'Testordner';
      }
      else if (ko) { for (const z of zps) jeZp[z] = await fotoOrdner(ko.drive_id, z); u = jeZp[zps[0]]; ordnerText = `${ko.jahr || ko.name} › ${zps.map(z => jeZp[z].name).join(', ')}`; if (!ko.objekt_id) await nachliefern(ko.drive_id).catch(() => 0); }
      else {
        const top = await kinder(ROOT), w = top.find(f => f.name === WARTE) || await neu(WARTE, ROOT);
        const kn = [kName(k), ortOhnePlz(k.ort)].filter(Boolean).join(' ').trim() || 'Kunde';
        u = (await kinder(w.id)).find(f => f.name === kn) || await neu(kn, w.id); ordnerText = 'wartet auf Kundenordner'; wartend = true;
      }
      if (body.aktion === 'vorbereiten') {
        const origin = String(body.origin || '');
        const ordnerIds = (body.dateien || []).map((f: any) => (jeZp[zpOk(f.zeitpunkt)] || u).id);
        const sitzungen = await Promise.all((body.dateien || []).map(async (f: any, i: number) => {
          const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name', { method: 'POST',
            headers: { Authorization: 'Bearer ' + tok.access_token, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': String(f.typ || 'image/jpeg'),
              ...(f.groesse ? { 'X-Upload-Content-Length': String(f.groesse) } : {}), ...(origin ? { Origin: origin } : {}) },
            body: JSON.stringify({ name: String(f.name || 'Foto.jpg'), parents: [ordnerIds[i]] }) });
          if (!r.ok) throw new Error('Google Drive: ' + ((await r.json().catch(() => ({})))?.error?.message || r.status));
          return r.headers.get('Location');
        }));
        return json({ sitzungen, ordner_id: u.id, ordner_ids: ordnerIds, ordner: ordnerText, wartend, kunde: kName(k) });
      }
      // Datei hochladen
      const bytes = Uint8Array.from(atob(String(body.daten || '')), c => c.charCodeAt(0));
      if (!bytes.length) return json({ error: 'Kein Bild erhalten.' }, 400);
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify({ name: String(body.dateiname || 'Foto.jpg'), parents: [u.id] })], { type: 'application/json' }));
      form.append('file', new Blob([bytes], { type: String(body.typ || 'image/jpeg') }));
      const d = await gapi('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name', { method: 'POST', body: form });
      await admin.from('foto_ablage').insert({ benutzer_id: user.id, kunde_id: k.id, drive_datei_id: d.id, dateiname: d.name, ordner_id: u.id, zeitpunkt: zpOk(body.zeitpunkt), lat: Number(body.lat) || null, lon: Number(body.lon) || null, wartend });
      if (wartend) await pendenzOrdnerFehlt(k.id, 1).catch(() => {});
      return json({ ok: true, datei: d.name, ordner: ordnerText, wartend, kunde: kName(k) });
    }
    return json({ error: 'Unbekannte Aktion.' }, 400);
  } catch (e) {
    return json({ error: String((e as any)?.message || e) }, 500);
  }
});
