// ============================================================================
// Pläne online ansehen (ohne Anmeldung): knechtgarten.com/p/<code> → /plan-qr.html?c=<code>
// Der Code steht mit QR auf der Zustimmungserklärung – pro Nachbar und Planfassung ein eigener (bew_planlink).
// Gibt nur diese Planfassung heraus (kurz gültige signierte Links) plus Bauvorhaben/Standort, und protokolliert
// Öffnen und Herunterladen (bew_planlink_log). Aufruf: POST { code } oder { code, datei } (Download melden).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const BUCKET = 'bew-unterlagen', GUELTIG = 3600 * 2;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { code, datei } = await req.json().catch(() => ({}));
    const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z2-9]{7}$/.test(c)) return json({ error: 'ungueltig' }, 404);
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: l } = await sb.from('bew_planlink').select('code,bewilligung_id,nachbar_id,plaene,signatur,erstellt_am').eq('code', c).maybeSingle();
    if (!l) return json({ error: 'ungueltig' }, 404);
    const geraet = (req.headers.get('user-agent') || '').slice(0, 200);
    if (datei) { await sb.from('bew_planlink_log').insert({ code: c, art: 'download', datei: String(datei).slice(0, 200), geraet }); return json({ ok: true }); }
    await sb.from('bew_planlink_log').insert({ code: c, art: 'geoeffnet', geraet });

    const { data: b } = await sb.from('bewilligung').select('bauvorhaben,strasse,plz,ort,gemeinde,parzelle,nachbarn,kunde:kunde_id(name,vorname,nachname,firma)').eq('id', l.bewilligung_id).maybeSingle();
    if (!b) return json({ error: 'ungueltig' }, 404);
    const k: any = b.kunde || {};
    const nb = ((b.nachbarn || []) as any[]).find((x) => x.id === l.nachbar_id);
    const { data: neuer } = await sb.from('bew_planlink').select('code').eq('bewilligung_id', l.bewilligung_id).eq('nachbar_id', l.nachbar_id)
      .gt('erstellt_am', l.erstellt_am).neq('signatur', l.signatur).limit(1);
    const plaene = (l.plaene || []) as any[];
    const { data: s } = plaene.length ? await sb.storage.from(BUCKET).createSignedUrls(plaene.map((p) => p.pfad), GUELTIG) : { data: [] };
    const url: Record<string, string> = {}; (s || []).forEach((z: any) => { if (z.signedUrl && z.path) url[z.path] = z.signedUrl; });
    return json({
      bauherr: k.firma || [k.vorname, k.nachname].filter(Boolean).join(' ') || k.name || '',
      standort: [b.strasse, [b.plz, b.ort].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      gemeinde: b.gemeinde || '', parzelle: b.parzelle || '', bauvorhaben: b.bauvorhaben || '',
      fuer: nb ? [nb.parzelle && 'Parzelle ' + nb.parzelle, nb.name].filter(Boolean).join(' · ') : '',
      neuer: !!(neuer && neuer.length),
      plaene: plaene.map((p) => ({ titel: p.titel, name: p.name, datum: p.datum, pruef: p.pruef, url: url[p.pfad] || null })),
    });
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
});
