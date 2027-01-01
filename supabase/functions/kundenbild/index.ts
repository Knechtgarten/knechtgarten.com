// Pläne «Kundenbild» (Knopf «Foto», seit 2026-12-30): 3D-Ansicht + Materialfotos → fotorealistisches Bild mit Google (Nano Banana 3). Nur Administrator.
// { bild: JPEG base64 der 3D-Ansicht, farbplan?: gleiche Ansicht mit einer Farbe pro Material, teile: [{ material_id, groesse, wo, farbe?, mass? }], masse?: [Text], regeln?: [{ gruppe, text }], hinweis?, format?, modell? } oder { bild, foto, korrektur, markiert?, teile?, format? } → { bild: JPEG base64 }
// An Google gehen nur die 3D-Ansicht, die Hauptfotos der Materialien und der Text. Keine Kundennamen, keine Adressen; Fotos «Nur intern» nie.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding/base64';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const MODELLE = ["gemini-nano-banana-3", "gemini-3-pro-image"], FORMATE = ['16:9', '3:2', '4:3', '1:1'];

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

  const b64 = (v: unknown, n: number) => typeof v === 'string' && v.length > 0 && v.length < n && /^[A-Za-z0-9+/=]+$/.test(v) ? v : null;

  try {
    const teile = (Array.isArray(b.teile) ? b.teile : []).slice(0, 40), ids = [...new Set(teile.filter((t: any) => t.material_id).map((t: any) => String(t.material_id)))].slice(0, 8), text = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').slice(0, n);
    const { data: mats, error } = ids.length ? await sb.from('material').select('id,name,gruppe,info,fotos').in('id', ids) : { data: [], error: null }; if (error) throw error;
    const farbplan = typeof b.farbplan === 'string' && b.farbplan.length < 6_000_000 && /^[A-Za-z0-9+/=]+$/.test(b.farbplan) ? b.farbplan : null;
    const korrektur = text(b.korrektur, 600), foto = korrektur ? b64(b.foto, 12_000_000) : null, markiert = korrektur ? b64(b.markiert, 12_000_000) : null; if (korrektur && !foto) return json({ error: 'Das Foto für die Änderung fehlt.' }, 400);
    const satz = (t: any) => t.satz ? `. REQUIRED, overrides the material photo (German): ${text(t.satz, 1400)}` : '';
    const matFotos: string[] = [], input: any[] = [{ type: 'image', mime_type: 'image/jpeg', data: b.bild }], zeilen: string[] = []; if (farbplan) input.push({ type: 'image', mime_type: 'image/jpeg', data: farbplan });
    for (const m of mats || []) {
      const foto = (m.fotos || []).find((f: any) => f.quelle !== 'intern'); let nr = 0;
      if (foto) { const { data, error: e } = await sb.storage.from('material').download(foto.pfad); if (e) throw e; input.push({ type: 'image', mime_type: 'image/jpeg', data: encodeBase64(new Uint8Array(await data.arrayBuffer())) }); nr = input.length; matFotos.push(text(m.name, 80).replace(/^TEST\s+/, '')); }
      const art = m.gruppe === 'mauer' ? 'WALL. Natural stones of clearly different lengths and heights, laid by hand, irregular courses, uneven faces, joints and edges like in the photo. Never a regular brick grid.' : m.gruppe === 'kies' ? 'GRAVEL. Loose fine stones. One continuous, completely irregular surface with subtle natural variation in tone. No tiling, no repeating patches, no bands. From this distance single stones are barely visible.' : `PAVING. Keep every joint line of image 1 exactly where it is: each outlined rectangle is one slab. Do not merge, enlarge or add slabs. Narrow joints.`;
      zeilen.push(`- «${text(m.name, 80).replace(/^TEST\s+/, '')}»: ${art}${nr ? ` Colour, surface and character from the photo in image ${nr}.` : ''}${m.info ? ` What the photo does not show (German, binding): ${text(m.info, 800)}` : ''}\n${teile.filter((t: any) => t.material_id === m.id).map((t: any) => `  · ${farbplan && t.farbe ? `the ${text(t.farbe, 20)} area in image 2: ` : ''}${text(t.wo, 200)}${t.groesse ? `, stone size ${text(t.groesse, 80)}` : ''}${t.mass ? `, ${text(t.mass, 900)}` : ''}${satz(t)}`).join('\n')}`);
    }
    for (const t of teile) if (!t.material_id) zeilen.push(`- ${farbplan && t.farbe ? `the ${text(t.farbe, 20)} area in image 2: ` : ''}${text(t.wo, 200)}${t.mass ? `, ${text(t.mass, 900)}` : ''}${satz(t)}`);
    const masse = (Array.isArray(b.masse) ? b.masse : []).slice(0, 40).map((x: unknown) => '- ' + text(x, 700)).join('\n');
    const regeln = (Array.isArray(b.regeln) ? b.regeln : []).slice(0, 6).map((x: any) => `- ${text(x?.gruppe, 20)}: ${text(x?.text, 1500)}`).join('\n');
    if (korrektur) input.splice(0, input.length, { type: 'image', mime_type: 'image/jpeg', data: foto }, { type: 'image', mime_type: 'image/jpeg', data: b.bild }, ...(markiert ? [{ type: 'image', mime_type: 'image/jpeg', data: markiert }] : []), ...input.slice(farbplan ? 2 : 1), { type: 'text', text: `Image 1 is a photo of a garden. Image 2 is the true-to-scale 3D model it was made from; it defines geometry, position and size of everything. ${markiert ? 'Image 3 is image 1 with magenta marks and numbers. They show where to change something; numbers in the wish refer to them. The marks themselves must never appear in the result. Change only what lies inside the marks, over the whole marked surface or object up to its natural edges, and let it join the surroundings seamlessly. ' : ''}Edit image 1 and change only this (wish in German): "${korrektur}"${matFotos.length ? `\n\nMaterial photos of this garden, only for use if the wish asks for that material; take just the material, not its surroundings: ${matFotos.map((n, i) => `image ${(markiert ? 4 : 3) + i} = «${n}»`).join(', ')}.` : ''}\n\nEverything else in image 1 stays exactly the same: framing, light, materials, plants and objects. If the wish concerns shape, position or size, follow image 2. The result is a realistic photo without text or lines.` });
    else input.push({ type: 'text', text: `Turn image 1 into a photograph of the finished garden, as a professional garden photographer would take it in Switzerland. Image 1 is a true-to-scale 3D model of the design. It is the only source for geometry.

GEOMETRY, must stay identical to image 1: camera position, lens, framing, every edge and outline, position, height and size of all surfaces, walls, steps, buildings, plants and furniture. If you laid the photo over image 1, all edges would match.

${farbplan ? 'Image 2 is a colour key from the same camera. The colours only tell you which material belongs where. None of these colours may appear in the photo. Every coloured area of image 2 must be there in the photo with its own material, at exactly this place and size. A wall in image 2 stays a vertical wall of full height; never replace it with lawn or a slope, never leave it out.\n\n' : ''}MATERIALS. The material photos show real products. Take only the material itself from them, never their furniture, buildings, plants or surroundings:
${zeilen.join('\n') || '- none defined'}

TRUE SIZES, use them to get the scale of textures right:
${masse || '- see image 1'}${regeln ? `

HOUSE RULES of the garden builder (German). They apply unless something above says otherwise, and never change the geometry:
${regeln}` : ''}

Plain areas in image 1 are placeholders without texture. Give them real surfaces at the right scale. Green ground is dense mown lawn with natural variation. Grey or white building blocks are a plain house with light render, without inventing windows or doors. Where the green ground ends in the picture, let it continue naturally into the meadow, following the slope. Plain grey vertical sides directly under raised surfaces next to a wall are a continuation of that wall in the same stone; without a wall nearby they are simple plain edges. Low-poly trees and shrubs become real ones with the same height, crown width and trunk position.

DO NOT ADD anything that is not in image 1: no edging or kerbs, no extra plants or shrubs, no paths, no decoration, no lit fire, no people, no text, no dimension lines. The empty background becomes a calm, slightly blurred meadow and sky, nothing else.

LIGHT: soft natural daylight, shadows in the same direction as in image 1, realistic exposure and contact shadows. It must look like a real photo, not like a rendering: no uniform textures, no visible repetition.${b.hinweis ? '\n\nADDITIONAL WISH (German): ' + text(b.hinweis, 600) : ''}` });

    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', signal: AbortSignal.timeout(130_000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' },
      body: JSON.stringify({ model: MODELLE.includes(b.modell) ? b.modell : MODELLE[0], store: false, input, response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: FORMATE.includes(b.format) ? b.format : '16:9', image_size: '2K' } }) });
    const a = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('kundenbild', r.status, JSON.stringify(a).slice(0, 1500)); return json({ error: `Google hat das Bild abgelehnt (${r.status}): ${String(a?.error?.message || '').slice(0, 300)}` }, 502); }
    const aus = (a.steps || []).flatMap((s: any) => s.content || []).filter((c: any) => c.type === 'image' && c.data).pop() || a.output_image;
    if (!aus?.data) { console.error('kundenbild ohne Bild', JSON.stringify(a).slice(0, 1500)); return json({ error: 'Google hat kein Bild zurückgegeben.' }, 502); }
    return json({ bild: aus.data, mime: aus.mime_type || 'image/jpeg', fotos: Math.max(0, input.length - 2 - (farbplan ? 1 : 0)) });
  } catch (e) { console.error('kundenbild', e); return json({ error: e instanceof Error && e.name === 'TimeoutError' ? 'Google hat zu lange gebraucht.' : 'Das Bild konnte nicht erstellt werden.' }, 500); }
});
