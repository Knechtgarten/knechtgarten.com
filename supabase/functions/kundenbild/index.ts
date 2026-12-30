// Pläne «Kundenbild» (Versuch, 2026-12-30): 3D-Ansicht + Materialfotos → fotorealistisches Bild mit Google (Nano Banana 3). Nur Administrator.
// { bild: JPEG base64 der 3D-Ansicht, teile: [{ material_id, groesse, wo }], hinweis?, format? } → { bild: JPEG base64 }
// An Google gehen nur die 3D-Ansicht, die Hauptfotos der Materialien und der Text. Keine Kundennamen, keine Adressen; Fotos «Nur intern» nie.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding/base64';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const MODELL = 'gemini-nano-banana-3', FORMATE = ['16:9', '3:2', '4:3', '1:1'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Nur POST.' }, 405);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: { user } } = await sb.auth.getUser((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  const { data: ben } = user ? await sb.from('benutzer').select('rolle').eq('id', user.id).maybeSingle() : { data: null };
  if (ben?.rolle !== 'admin') return json({ error: 'Nur für den Administrator.' }, 403);
  const key = Deno.env.get('GEMINI_API_KEY'); if (!key) return json({ error: 'Der Google-Zugang ist nicht hinterlegt.' }, 400);
  let b: any; try { b = await req.json(); } catch { return json({ error: 'Ungültige Anfrage.' }, 400); }
  if (typeof b?.bild !== 'string' || b.bild.length > 6_000_000 || !/^[A-Za-z0-9+/=]+$/.test(b.bild)) return json({ error: 'Die 3D-Ansicht fehlt.' }, 400);

  try {
    const teile = (Array.isArray(b.teile) ? b.teile : []).slice(0, 40), ids = [...new Set(teile.map((t: any) => String(t.material_id)))].slice(0, 12);
    const { data: mats, error } = ids.length ? await sb.from('material').select('id,name,gruppe,details,fotos').in('id', ids) : { data: [], error: null }; if (error) throw error;
    const input: any[] = [{ type: 'image', mime_type: 'image/jpeg', data: b.bild }], zeilen: string[] = [];
    for (const m of mats || []) {
      const foto = (m.fotos || []).find((f: any) => f.quelle !== 'intern'), wo = teile.filter((t: any) => t.material_id === m.id), name = String(m.name).replace(/^TEST\s+/, ''); let nr = '';
      if (foto) { const { data, error: e } = await sb.storage.from('material').download(foto.pfad); if (e) throw e; input.push({ type: 'image', mime_type: 'image/jpeg', data: encodeBase64(new Uint8Array(await data.arrayBuffer())) }); nr = `Bild ${input.length}`; }
      zeilen.push(`- ${wo.map((t: any) => `${String(t.wo).slice(0, 200)}${t.groesse ? ` (${String(t.groesse).slice(0, 40)})` : ''}`).join('; ')}: ${name}${m.details?.muster ? ', ' + m.details.muster : ''}.${nr ? ` Aussehen wie das Material «${name}» in ${nr}.` : ''}`);
    }
    input.push({ type: 'text', text: `Bild 1 ist die einfache 3D-Ansicht einer Gartenplanung in der Schweiz. Mach daraus ein fotorealistisches Bild, wie ein Foto des fertigen Gartens.

Unverändert aus Bild 1 bleiben: Kamerastandpunkt, Blickwinkel, Bildausschnitt, Umriss, Lage, Höhe und Grösse aller Mauern, Flächen, Gebäude, Pflanzen und Gegenstände. Nichts weglassen, nichts Zusätzliches bauen.

Die weiteren Bilder zeigen echte Materialien. Übernimm daraus nur Farbe, Oberfläche, Steinform, Fugen und Verlegeart. Die übrige Szene dieser Fotos (Gebäude, Pflanzen, Möbel, Himmel) gehört nicht ins Ergebnis.
${zeilen.join('\n')}

Steine und Platten sind im Verhältnis zur Mauer oder Fläche so gross wie angegeben; Bild 1 zeigt diese Grösse schon richtig.
Hellgrüne Flächen sind gepflegter Rasen. Weisse und graue Gebäude sind ein schlicht verputztes, helles Haus. Der weisse Hintergrund mit Gitterlinien und der Rand des Modells werden zu natürlicher, ruhiger Umgebung mit Wiese und Himmel.
Licht: freundlicher Sommertag, weiche Schatten in der gleichen Richtung wie in Bild 1. Keine Menschen, keine Schrift, keine Linien und Masse.${b.hinweis ? '\nZusätzlich: ' + String(b.hinweis).slice(0, 600) : ''}` });

    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', signal: AbortSignal.timeout(130_000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' },
      body: JSON.stringify({ model: MODELL, store: false, input, response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: FORMATE.includes(b.format) ? b.format : '16:9', image_size: '2K' } }) });
    const a = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('kundenbild', r.status, JSON.stringify(a).slice(0, 1500)); return json({ error: `Google hat das Bild abgelehnt (${r.status}): ${String(a?.error?.message || '').slice(0, 300)}` }, 502); }
    const aus = (a.steps || []).flatMap((s: any) => s.content || []).filter((c: any) => c.type === 'image' && c.data).pop() || a.output_image;
    if (!aus?.data) { console.error('kundenbild ohne Bild', JSON.stringify(a).slice(0, 1500)); return json({ error: 'Google hat kein Bild zurückgegeben.' }, 502); }
    return json({ bild: aus.data, mime: aus.mime_type || 'image/jpeg', verbrauch: a.usage || null, fotos: input.length - 2 });
  } catch (e) { console.error('kundenbild', e); return json({ error: e instanceof Error && e.name === 'TimeoutError' ? 'Google hat zu lange gebraucht.' : 'Das Bild konnte nicht erstellt werden.' }, 500); }
});
