// ============================================================================
// Fotoliste: «Was fotografieren» per KI aus den Offerten des Projekts (bzw. des
// Kunden) in Stichworten, z. B. «Natursteinbelag, Pool, Bepflanzung».
// Body: { id } (Zeile in fotoliste)  →  { was }   – schreibt nur, wenn «was» leer ist
// ============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const MODELLE = ['claude-haiku-5-5', 'claude-sonnet-5-5'];
const NEBEN = /arbeitsleistung|maschinen|logistik|transport|regie|baustellen|fahr|entsorgung|planung/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const nutzer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: { user } } = await nutzer.auth.getUser();
    if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
    const { id, probe } = await req.json();
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    // probe = { kunde_id, projekt_id }: nur Vorschlag zurückgeben, nichts speichern (Test)
    const { data: f } = probe ? { data: { id: null, was: null, ...probe } } : await admin.from('fotoliste').select('id,kunde_id,projekt_id,was').eq('id', id).maybeSingle();
    if (!f) return json({ error: 'Eintrag nicht gefunden.' }, 404);

    // Offerten: die des Projekts, sonst die letzten des Kunden
    let titel = '', ids: string[] = [];
    if (f.projekt_id) { const { data: p } = await admin.from('projekt').select('titel,offerte_ids').eq('id', f.projekt_id).maybeSingle(); titel = p?.titel || ''; ids = p?.offerte_ids || []; }
    let q = admin.from('offerte').select('titel,kosten_snapshot,offertentyp(name)');
    q = ids.length ? q.in('id', ids) : f.kunde_id ? q.eq('kunde_id', f.kunde_id).order('datum', { ascending: false }).limit(4) : q.limit(0);
    const { data: offs } = await q;
    const teile: string[] = [];
    if (titel) teile.push('Projekt: ' + titel);
    for (const o of offs || []) {
      const pos = ((o.kosten_snapshot as any)?.gruppen || []).filter((g: any) => !NEBEN.test(g.label || ''))
        .flatMap((g: any) => (g.zeilen || []).filter((z: any) => !z.geloescht && ((z.betrag || 0) > 0 || (z.menge || 0) > 0)).map((z: any) => String(z.bezeichnung || '').slice(0, 80)));
      teile.push(`Offerte «${o.titel || ''}» (${(o as any).offertentyp?.name || ''}): ${[...new Set(pos)].slice(0, 40).join('; ')}`);
    }
    if (!teile.length) return json({ was: null });

    const key = Deno.env.get('ANTHROPIC_API_KEY');
    if (!key) return json({ error: 'ANTHROPIC_API_KEY fehlt.' }, 500);
    const SYSTEM = 'Du hilfst einem Gartenbauunternehmen (Knechtgarten) bei der Fotoliste: welche fertigen Gartenteile lohnen sich zu fotografieren? '
      + 'Antworte NUR mit 1 bis 5 kurzen Stichworten auf Deutsch (Schweiz, ss statt ß), durch Komma getrennt, sichtbare Bauteile/Gestaltung, '
      + 'z. B. «Natursteinbelag, Verblendmauer, Pool, Bepflanzung». Wichtigster Hinweis sind die Offertentitel (z. B. «Mauern – Neubau» = Mauer), die Positionen ergänzen. '
      + 'Keine Arbeitsleistungen, kein Verbrauchsmaterial (Reiniger, Abdeckung, Samen, Erde, Unterbau), keine Technik (Pumpe, Wärmepumpe, Filter, Schacht, Tank, Abdeckung), keine Produkt- oder Artikelnamen (allgemeine Begriffe wie «Pflanzgefässe»), kein Rasen ausser es ist das Hauptthema, keine Sätze. '
      + 'Ist nichts Fotografierbares erkennbar (z. B. nur Testdaten), antworte genau mit: -';
    let was = '', fehler = '';
    for (const model of MODELLE) {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        // Claude 5 denkt standardmässig: Haiku 5.5 «disabled», Sonnet 5.5 nur «between_tools»
        body: JSON.stringify({ model, max_tokens: 1000, thinking: { type: model.includes('haiku') ? 'disabled' : 'between_tools' }, system: SYSTEM, messages: [{ role: 'user', content: teile.join('\n').slice(0, 12000) }] }) });
      const d = await r.json();
      if (!r.ok) { fehler = model + ': ' + (d?.error?.message || r.status); continue; }
      was = (d.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('').replace(/[«»"\n]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
      if (/^-?$/.test(was)) { was = ''; fehler = 'nichts erkennbar'; break; }
      if (was) break;
      fehler = model + ': leer (' + d.stop_reason + ', ' + (d.content || []).map((c: any) => c.type).join('+') + ')';
    }
    if (!was) return json({ was: null, fehler });
    if (!f.id) return json({ was });
    await admin.from('fotoliste').update({ was: was.slice(0, 200) }).eq('id', f.id).is('was', null);
    return json({ was });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
