// Gartenscan (2026-12-30): Film vom Garten an Splat3D schicken und das fertige 3D (SOG) in den Speicher «garten-scan» holen. Büro und Administrator.
// { aktion: 'liste' } → Scans bei Splat3D ohne Kunde · 'holen' { kunde_id, objekt_id?, name, dienst_id } → Zeile. So arbeitet die Seite: Splat3D nimmt Filme nur von der eigenen Webseite an (CORS, geprüft 2026-12-30).
// 'neu' und 'start' (Film direkt hochladen) funktionieren, sobald der Film nicht aus dem Browser kommt oder Splat3D knechtgarten.com freigibt.
// { aktion: 'bereit' } → { ok } · 'neu' { kunde_id, objekt_id?, name, typ, groesse, qualitaet? } → { id, upload_url, typ } (der Browser lädt den Film direkt dorthin)
// 'start' { id } · 'stand' { id } → Zeile · 'weg' { id }. Splat3D meldet sich zudem selber (Webhook ?hook=<id>, signiert), darum ohne JWT-Prüfung am Eingang.
// An Splat3D gehen nur der Film und eine Nummer, nie Kundenname oder Adresse. Schlüssel: Secret SPLAT3D_API_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const URL_SB = Deno.env.get('SUPABASE_URL')!, SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, API = 'https://api.splat-3d.com/v1';
const TYPEN = ['video/x-insv', 'video/x-osv', 'video/mp4', 'video/quicktime'], STUFEN = ['fast', 'standard', 'quality', 'ultra'], TOPF = 'garten-scan';
const db = createClient(URL_SB, SR);

async function hmac(key: string, text: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)))].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const geheim = (id: string) => hmac(SR, 'gartenscan:' + id);
const gleich = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0); return d === 0; };

const FEHLER: Record<string, string> = {
  insufficient_credits: 'Das Guthaben bei Splat3D reicht nicht. Bitte dort aufladen.', unauthorized: 'Der Schlüssel von Splat3D stimmt nicht.',
  queue_full: 'Bei Splat3D laufen schon zwei Scans. Bitte in ein paar Minuten nochmals starten.', rate_limited: 'Splat3D ist gerade ausgelastet. Bitte kurz warten.',
  source_missing: 'Der Film ist nicht vollständig angekommen.', source_unusable: 'Diesen Film kann Splat3D nicht brauchen.', payload_too_large: 'Der Film ist zu gross (höchstens 5 GB).',
};
async function splat(pfad: string, method = 'GET', body?: unknown, kopf: Record<string, string> = {}) {
  const key = Deno.env.get('SPLAT3D_API_KEY'); if (!key) throw new Error('Der Zugang zu Splat3D ist noch nicht hinterlegt.');
  const r = await fetch(API + pfad, { method, signal: AbortSignal.timeout(60_000), headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}), ...kopf }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return null;
  const a = await r.json().catch(() => ({}));
  if (!r.ok) { const c = a?.error?.code || ''; console.error('splat3d', method, r.status, JSON.stringify(a).slice(0, 800)); throw Object.assign(new Error(FEHLER[c] ? FEHLER[c] + (c === 'source_unusable' && a.error.message ? ` (${String(a.error.message).slice(0, 200)})` : '') : `Splat3D meldet: ${String(a?.error?.message || r.status).slice(0, 200)}`), { status: r.status }); }
  // Je nach Stand der Schnittstelle heissen die Felder scene_id oder sceneId: immer als scene_id weitergeben
  const d = a?.data ?? a, klein = (o: any) => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()), v])) as any : o;
  return Array.isArray(d) ? d.map(klein) : klein(d);
}
const setze = async (id: string, w: Record<string, unknown>) => { const { data, error } = await db.from('garten_scan').update({ ...w, geaendert_am: new Date().toISOString() }).eq('id', id).select('*').maybeSingle(); if (error) throw error; return data; };

// Stand beim Dienst abfragen; ist das 3D fertig, gleich holen und ablegen
async function nachsehen(z: any) {
  if (z.status !== 'rechnet' || !z.dienst_id) return z;
  const s = await splat(`/scenes/${z.dienst_id}`);
  if (s.status === 'failed' || s.status === 'cancelled') return await setze(z.id, { status: 'fehler', meldung: String(s.processing_error || 'Splat3D konnte aus diesem Film kein 3D rechnen.').slice(0, 400) });
  if (s.status !== 'complete') return await setze(z.id, { fortschritt: Math.max(z.fortschritt, Math.min(99, Math.round(Number(s.processing_pct) || 0))), meldung: s.eta_seconds ? `noch ca. ${Math.max(1, Math.round(s.eta_seconds / 60))} Min.` : '' });
  const r = await fetch(`${API}/scenes/${z.dienst_id}/download?format=sog`, { headers: { Authorization: `Bearer ${Deno.env.get('SPLAT3D_API_KEY')}` }, signal: AbortSignal.timeout(120_000) });
  if (!r.ok) throw new Error(`Das fertige 3D liess sich nicht holen (${r.status}).`);
  const art = (r.headers.get('X-Splat-Format') || 'sog').toLowerCase(), end = ['sog', 'spz', 'ply'].includes(art) ? art : 'sog', b = new Uint8Array(await r.arrayBuffer()), datei = `${z.id}/scan.${end}`;
  const { error } = await db.storage.from(TOPF).upload(datei, b, { contentType: 'application/octet-stream', upsert: true }); if (error) throw error;
  return await setze(z.id, { status: 'bereit', fortschritt: 100, meldung: '', datei, groesse: b.length });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Nur POST.' }, 405);
  const hook = new URL(req.url).searchParams.get('hook');
  if (hook) {
    const roh = await req.text(), sig = Object.fromEntries((req.headers.get('X-Splat-Signature') || '').split(',').map((t) => t.trim().split('=')));
    if (!/^[0-9a-f-]{36}$/.test(hook) || !sig.t || !sig.v1 || Math.abs(Date.now() / 1000 - Number(sig.t)) > 300 || !gleich(await hmac(await geheim(hook), `${sig.t}.${roh}`), sig.v1)) return json({ error: 'Signatur stimmt nicht.' }, 401);
    const { data: z } = await db.from('garten_scan').select('*').eq('id', hook).maybeSingle();
    if (z) (globalThis as any).EdgeRuntime.waitUntil(nachsehen(z).catch((e: Error) => console.error('gartenscan hook', e.message)));
    return json({ ok: true });
  }
  const auth = req.headers.get('Authorization') || '', als = createClient(URL_SB, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await db.auth.getUser(auth.replace(/^Bearer\s+/i, '')); if (!user) return json({ error: 'Bitte neu anmelden.' }, 401);
  const { data: darf } = await als.rpc('ist_buero_oder_admin'); if (darf !== true) return json({ error: 'Nur für das Büro.' }, 403);
  let b: any; try { b = await req.json(); } catch { return json({ error: 'Ungültige Anfrage.' }, 400); }
  try {
    if (b.aktion === 'bereit') return json({ ok: !!Deno.env.get('SPLAT3D_API_KEY') });
    // Scans, die auf der Seite von Splat3D hochgeladen wurden und noch bei keinem Kunden liegen
    if (b.aktion === 'liste') {
      const s = await splat('/scenes?limit=50'), { data: da, error } = await db.from('garten_scan').select('dienst_id').not('dienst_id', 'is', null); if (error) throw error;
      const weg = new Set((da || []).map((x: any) => x.dienst_id));
      return json((Array.isArray(s) ? s : []).map((x: any) => ({ id: x.scene_id || x.id, titel: x.title || '', status: x.status, prozent: x.processing_pct ?? null, am: x.created_at || null })).filter((x: any) => x.id && !weg.has(x.id)));
    }
    if (b.aktion === 'holen') {
      const did = String(b.dienst_id || ''); if (!/^[\w-]{4,80}$/.test(did)) return json({ error: 'Diesen Scan gibt es nicht.' }, 400);
      const s = await splat(`/scenes/${did}`); if (['uploading', 'failed', 'cancelled'].includes(s.status)) return json({ error: 'Dieser Scan wird bei Splat3D nicht gerechnet. Bitte dort nachsehen.' }, 400);
      await splat(`/scenes/${did}`, 'PATCH', { visibility: 'private' });
      const { data: z, error } = await db.from('garten_scan').insert({ kunde_id: b.kunde_id, objekt_id: b.objekt_id || null, name: String(b.name || 'Garten').slice(0, 80), dienst_id: did, status: 'rechnet', erstellt_von: user.id }).select('*').single(); if (error) throw error;
      return json(z);
    }
    if (b.aktion === 'neu') {
      if (!TYPEN.includes(b.typ)) return json({ error: 'Diese Art Film geht nicht. Möglich sind INSV, OSV, MP4 und MOV.' }, 400);
      if (!(b.groesse > 0) || b.groesse > 5e9) return json({ error: FEHLER.payload_too_large }, 400);
      if (!Deno.env.get('SPLAT3D_API_KEY')) return json({ error: 'Der Zugang zu Splat3D ist noch nicht hinterlegt.' }, 400);
      const { data: z, error } = await db.from('garten_scan').insert({ kunde_id: b.kunde_id, objekt_id: b.objekt_id || null, name: String(b.name || 'Garten').slice(0, 80), erstellt_von: user.id }).select('*').single(); if (error) throw error;
      try {
        const s = await splat('/scenes', 'POST', { title: 'Scan ' + z.id.slice(0, 8), content_type: b.typ, file_size: b.groesse, preset: STUFEN.includes(b.qualitaet) ? b.qualitaet : 'quality', webhook_url: `${URL_SB}/functions/v1/gartenscan?hook=${z.id}`, webhook_secret: await geheim(z.id) });
        s.scene_id ||= s.id; if (!s.scene_id || !s.upload_url) throw new Error('Splat3D hat unerwartet geantwortet.');
        await setze(z.id, { dienst_id: s.scene_id }); await splat(`/scenes/${s.scene_id}`, "PATCH", { visibility: "private" }); return json({ id: z.id, upload_url: s.upload_url, typ: b.typ });
      } catch (e) { await db.from('garten_scan').delete().eq('id', z.id); throw e; }
    }
    const { data: z, error } = await db.from('garten_scan').select('*').eq('id', String(b.id || '')).maybeSingle(); if (error) throw error; if (!z) return json({ error: 'Diesen Scan gibt es nicht mehr.' }, 404);
    if (b.aktion === 'start') { if (z.status === 'rechnet' || z.status === 'bereit') return json(z); await splat(`/scenes/${z.dienst_id}/process`, 'POST', {}, { 'Idempotency-Key': 'start-' + z.id }); return json(await setze(z.id, { status: 'rechnet', fortschritt: 0, meldung: '' })); }
    if (b.aktion === 'stand') return json(await nachsehen(z));
    if (b.aktion === 'weg') {
      if (z.dienst_id) try { await splat(`/scenes/${z.dienst_id}`, 'DELETE'); } catch (e) { if ((e as any).status !== 404) throw e; }
      if (z.datei) { const { error: e } = await db.storage.from(TOPF).remove([z.datei]); if (e) throw e; }
      const { error: e } = await db.from('garten_scan').delete().eq('id', z.id); if (e) throw e; return json({ ok: true });
    }
    return json({ error: 'Unbekannte Aktion.' }, 400);
  } catch (e) { console.error('gartenscan', (e as Error).message); return json({ error: (e as Error).message || 'Unbekannter Fehler' }, 502); }
});
