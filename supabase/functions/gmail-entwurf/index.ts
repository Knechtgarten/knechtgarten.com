// ============================================================================
// Gmail-Entwurf im Postfach der angemeldeten Person anlegen (z. B. Bitte um
// Google-Bewertung aus dem Pendenzen-Tool). Nutzt die bestehende Google-
// Verbindung (google_verbindung, Recht gmail.modify oder gmail.compose) und
// hängt die Standard-Signatur aus Gmail an.
// Body: { an, betreff, text, anhang? }  →  { id, messageId, konto }
// anhang (seit 2026-12-15, z. B. Pflegeplan): { name, typ, daten }  daten = Base64, max. ca. 8 MB
// anhaenge (seit 2026-12-18, z. B. mehrere Offerten-PDFs): [{ name, typ, daten }, …] – zusammen max. ca. 8 MB
// ============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const b64 = (s: string) => { const b = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(t); };
const b64url = (s: string) => b64(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// Klartext → HTML: Absätze, Zeilenumbrüche, Links klickbar
const zuHtml = (t: string) => t.replace(/\r/g, '').split(/\n{2,}/).map((a) =>
  '<p style="margin:0 0 1em">' + esc(a).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>') + '</p>').join('');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const nutzer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: { user } } = await nutzer.auth.getUser();
    if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
    const { an, betreff, text, anhang, anhaenge } = await req.json();
    const teile: any[] = [...(anhang ? [anhang] : []), ...(Array.isArray(anhaenge) ? anhaenge : [])];
    if (teile.some((a) => !a?.name || !a?.daten) || teile.reduce((s, a) => s + String(a.daten).length, 0) > 11_000_000) return json({ error: 'Anhang fehlt oder ist zu gross.' }, 400);
    if (!an || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(an).trim())) return json({ error: 'Keine gültige Mailadresse.' }, 400);
    if (!text) return json({ error: 'Text fehlt.' }, 400);

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: v } = await admin.from('google_verbindung').select('refresh_token,scope').eq('benutzer_id', user.id).maybeSingle();
    if (!v || !/gmail\.(modify|compose)|mail\.google\.com/.test(v.scope || '')) return json({ error: 'gmail_fehlt' });
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ refresh_token: v.refresh_token, client_id: CLIENT_ID, client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')!, grant_type: 'refresh_token' }) });
    const t = await tr.json();
    if (!t.access_token) return json({ error: 'gmail_fehlt' });
    const H = { Authorization: 'Bearer ' + t.access_token };

    // Absender + Signatur (Standard-Absender in Gmail)
    let konto = '', signatur = '';
    try {
      const s = await (await fetch('https://gmail.googleapis.com/gmail/v1/users/me/settings/sendAs', { headers: H })).json();
      const d = (s.sendAs || []).find((x: any) => x.isDefault) || (s.sendAs || [])[0];
      if (d) { konto = d.sendAsEmail || ''; signatur = d.signature || ''; }
    } catch (_) { /* ohne Signatur weiter */ }

    // Signatur hat schon einen Gruss → «Freundliche Grüsse» am Textende weglassen (sonst doppelt)
    let rumpf = String(text).replace(/\r/g, '').trim();
    if (/gr(ü|&uuml;|ue|u)(ss|ß|&szlig;)e/i.test(signatur.replace(/<[^>]+>/g, ' '))) rumpf = rumpf.replace(/\n+\s*((freundliche|herzliche|liebe|beste)\s+)?gr(ü|ue)(ss|ß)e[^\n]*$/i, '').trim();
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px">${zuHtml(rumpf)}${signatur ? `<br><div class="gmail_signature">${signatur}</div>` : ''}</div>`;
    const kopf = [`To: ${String(an).trim()}`, `Subject: =?UTF-8?B?${b64(String(betreff || ''))}?=`, 'MIME-Version: 1.0'];
    const htmlTeil = ['Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(html).replace(/.{76}/g, '$&\r\n')];
    let mime: string;
    if (teile.length) {
      const grenze = 'kg' + crypto.randomUUID().replace(/-/g, '');
      const anh = teile.flatMap((a) => {
        const name = String(a.name).replace(/["\r\n]/g, '');
        const typ = /^[\w.+-]+\/[\w.+-]+$/.test(String(a.typ || '')) ? String(a.typ) : 'application/octet-stream';
        return [`--${grenze}`, `Content-Type: ${typ}; name="=?UTF-8?B?${b64(name)}?="`, `Content-Disposition: attachment; filename="=?UTF-8?B?${b64(name)}?="`, 'Content-Transfer-Encoding: base64', '',
          String(a.daten).replace(/\s+/g, '').replace(/.{76}/g, '$&\r\n')];
      });
      mime = [...kopf, `Content-Type: multipart/mixed; boundary="${grenze}"`, '', `--${grenze}`, ...htmlTeil, ...anh, `--${grenze}--`, ''].join('\r\n');
    } else mime = [...kopf, ...htmlTeil].join('\r\n');
    const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { raw: b64url(mime) } }) });
    const d = await r.json();
    if (!r.ok) return json({ error: /insufficient|PERMISSION/i.test(JSON.stringify(d)) ? 'gmail_fehlt' : ('Gmail: ' + (d?.error?.message || r.status)) });
    return json({ id: d.id, messageId: d.message?.id, konto });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
