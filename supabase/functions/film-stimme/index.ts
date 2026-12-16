// ============================================================================
// Erklärfilme (anleitung-live-v1.html): Sätze sprechen lassen (Gemini Text-to-Speech, 2026-12-17)
// Jeder Satz wird einmal gesprochen und als MP3 im öffentlichen Bucket «film-ton» abgelegt.
// Dateiname = Prüfsumme aus Stimme + Satz (gleich gerechnet in kg-film.js): ändert sich ein Satz, braucht es nur ihn neu.
//
//   { aktion: 'modelle' }                  verfügbare Sprach-Modelle
//   { text, stimme, neu? }                 Satz sprechen + speichern → { datei, sekunden, neu }
//   { aktion: 'pruefen', text, stimme }    gespeicherten Satz zurückschreiben lassen (Kontrolle) → { gehoert }
// Nur Admins. Aufruf: sb.functions.invoke('film-stimme', { body })
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Mp3Encoder } from 'npm:@breezystack/lamejs@1.2.7';

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const datei = async (stimme: string, text: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stimme + '|' + text)))).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 20) + '.mp3';
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };

// PCM (16 Bit, mono) → Stille vorne und hinten weg → MP3 mit 64 kbit/s
function mp3(pcm: Int16Array, rate: number): Uint8Array {
  let a = 0, e = pcm.length - 1; while (a < e && Math.abs(pcm[a]) < 350) a++; while (e > a && Math.abs(pcm[e]) < 350) e--;
  const l = pcm.subarray(Math.max(0, a - Math.round(rate * .08)), Math.min(pcm.length, e + Math.round(rate * .2)));
  const enc = new Mp3Encoder(1, rate, 64), teile: Uint8Array[] = [];
  for (let i = 0; i < l.length; i += 1152) { const t = enc.encodeBuffer(l.subarray(i, i + 1152)); if (t.length) teile.push(new Uint8Array(t)); }
  const r = enc.flush(); if (r.length) teile.push(new Uint8Array(r));
  const aus = new Uint8Array(teile.reduce((s, t) => s + t.length, 0)); let o = 0; teile.forEach(t => { aus.set(t, o); o += t.length; }); return aus;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('GEMINI_API_KEY');
    const sbA = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
    const { data: { user } } = await sbA.auth.getUser(); if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
    const { data: ich } = await sbA.from('benutzer').select('rolle').eq('id', user.id).maybeSingle();
    if (ich?.rolle !== 'admin') return json({ error: 'Nur Admins.' }, 403);
    if (!key) return json({ error: 'GEMINI_API_KEY fehlt.' }, 400);
    const kopf = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
    const { aktion, text: roh, stimme = 'Sulafat', neu } = await req.json().catch(() => ({}));

    if (aktion === 'modelle') { const r = await (await fetch(`${API}?pageSize=1000`, { headers: kopf })).json();
      return json({ modelle: (r.models || []).map((m: any) => m.name).filter((n: string) => /tts/i.test(n)), fehler: r.error?.message }); }

    const text = String(roh || '').trim(); if (!text || text.length > 400) return json({ error: 'Text fehlt oder ist zu lang.' }, 400);
    if (!/^[A-Za-z]{3,20}$/.test(stimme)) return json({ error: 'Stimme unbekannt.' }, 400);
    const sb = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!).storage.from('film-ton'), name = await datei(stimme, text);

    if (aktion === 'pruefen') { const { data: f } = await sb.download(name); if (!f) return json({ error: 'Noch nicht gesprochen.' }, 404);
      const r = await (await fetch(`${API}/gemini-flash-latest:generateContent`, { method: 'POST', headers: kopf, body: JSON.stringify({ contents: [{ parts: [{ text: 'Schreibe wörtlich auf, was gesprochen wird. Nur den Text, nichts ergänzen.' }, { inline_data: { mime_type: 'audio/mp3', data: b64(new Uint8Array(await f.arrayBuffer())) } }] }] }) })).json();
      return json({ gehoert: (r.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('').trim(), fehler: r.error?.message }); }

    if (!neu) { const { data: da } = await sb.list('', { search: name, limit: 1 }); if (da?.length) return json({ datei: name, neu: false }); }
    // Nur den Satz schicken: eine Regieanweisung davor liest das Modell mit vor
    let letzter = '';
    for (const modell of ['gemini-3.8-flash-tts']) {   // bewusst nur eines: sonst klingt ein Film gemischt
      const res = await fetch(`${API}/${modell}:generateContent`, { method: 'POST', headers: kopf, body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { languageCode: "de-DE", voiceConfig: { prebuiltVoiceConfig: { voiceName: stimme } } } } }) });
      const r = await res.json().catch(() => ({})), t = r.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData)?.inlineData;
      if (!t) { letzter = `${modell}: ${r.error?.message || 'kein Ton'}`; continue; }
      const u = Uint8Array.from(atob(t.data), c => c.charCodeAt(0)), rate = +(/rate=(\d+)/.exec(t.mimeType)?.[1] || 24000), pcm = new Int16Array(u.buffer, 0, u.length >> 1);
      const { error } = await sb.upload(name, mp3(pcm, rate), { contentType: 'audio/mpeg', cacheControl: '31536000', upsert: true }); if (error) throw error;
      return json({ datei: name, sekunden: +(pcm.length / rate).toFixed(1), modell, neu: true });
    }
    return json({ error: letzter }, 502);
  } catch (e) { return json({ error: (e as Error).message }, 500); }
});
