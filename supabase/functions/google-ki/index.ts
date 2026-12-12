// ============================================================================
// Google-Verbindung für KI-Funktionen (Dokumentensuche, KI-Offerte).
// OAuth-Client «KI-Agent (MCP)» (Häkchen «AI-powered agent»), Zugriff auf
// Gmail/Drive nur über Googles MCP-Server (Pflicht ab 1.2.2027).
// Browser: GIS Code-Client (redirect 'postmessage') → Code hierher.
// Aktionen: tauschen {code} | status | trennen | test (nur Admin: Werkzeugliste)
// ============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2';
import { MCP_URL, McpClient, agentToken } from '../_shared/google-mcp.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const nutzer = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: { user } } = await nutzer.auth.getUser();
    if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const clientId = Deno.env.get('GOOGLE_AGENT_CLIENT_ID'), secret = Deno.env.get('GOOGLE_AGENT_CLIENT_SECRET');
    if (!clientId || !secret) return json({ error: 'GOOGLE_AGENT_CLIENT_ID/SECRET ist serverseitig nicht gesetzt.' }, 500);
    const body = await req.json().catch(() => ({}));
    const aktion = body?.aktion;

    if (aktion === 'clientId') return json({ clientId });

    if (aktion === 'clientPruefen') {
      // Prüft Client-ID/Secret mit einem ungültigen Refresh-Token: invalid_grant = Client ok, invalid_client = Secret falsch
      const r = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ refresh_token: 'x', client_id: clientId, client_secret: secret, grant_type: 'refresh_token' }),
      });
      const t = await r.json().catch(() => ({}));
      return json({ google: t.error || 'ok', laenge: secret.length, beginn: secret.slice(0, 7) });
    }

    if (aktion === 'tauschen') {
      if (!body.code) return json({ error: 'code fehlt.' }, 400);
      const r = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: body.code, client_id: clientId, client_secret: secret, redirect_uri: 'postmessage', grant_type: 'authorization_code' }),
      });
      const t = await r.json();
      if (!r.ok) return json({ error: 'Google: ' + (t.error_description || t.error) }, 400);
      if (!t.refresh_token) return json({ error: 'Google hat kein Dauer-Token geliefert. Bitte unter myaccount.google.com › Sicherheit › Drittanbieter-Zugriff «Knechtgarten» entfernen und neu verbinden.' }, 400);
      let email: string | null = null;
      try {
        const p = JSON.parse(atob(String(t.id_token || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        email = p.email || null;
      } catch { /* ohne Mail */ }
      const { error } = await admin.from('google_verbindung_ki').upsert({
        benutzer_id: user.id, refresh_token: t.refresh_token, scope: t.scope ?? null, email, aktualisiert_am: new Date().toISOString(),
      });
      if (error) return json({ error: error.message }, 500);
      return json({ verbunden: true, email, scope: t.scope });
    }

    if (aktion === 'status') {
      const { data } = await admin.from('google_verbindung_ki').select('email, scope, aktualisiert_am').eq('benutzer_id', user.id).maybeSingle();
      return json({ verbunden: !!data, email: data?.email ?? null, scope: data?.scope ?? null, seit: data?.aktualisiert_am ?? null });
    }

    if (aktion === 'trennen') {
      const { data } = await admin.from('google_verbindung_ki').select('refresh_token').eq('benutzer_id', user.id).maybeSingle();
      if (data) await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(data.refresh_token), { method: 'POST' }).catch(() => {});
      await admin.from('google_verbindung_ki').delete().eq('benutzer_id', user.id);
      return json({ verbunden: false });
    }

    if (aktion === 'test') {
      // Nur Admin: Werkzeugliste der MCP-Server (keine Tokens in der Antwort)
      const { data: istAdmin } = await nutzer.rpc('ist_admin');
      if (!istAdmin) return json({ error: 'Nur für Admin.' }, 403);
      const { data } = await admin.from('google_verbindung_ki').select('refresh_token').eq('benutzer_id', user.id).maybeSingle();
      if (!data) return json({ error: 'Nicht verbunden.' }, 400);
      const token = await agentToken(data.refresh_token);
      if (body.dokumentensuche) {
        // Test der Dokumentensuche über MCP mit dem KI-Token (Token bleibt serverseitig)
        const r = await fetch(url + '/functions/v1/dokumenten-suche', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + Deno.env.get('SUPABASE_ANON_KEY') },
          body: JSON.stringify({ ...body.dokumentensuche, client: 'ki', googleAccessToken: token, mitarbeiterEmail: user.email }),
        });
        return json({ status: r.status, antwort: await r.json().catch(() => null) });
      }
      const aus: Record<string, unknown> = {};
      for (const [k, u] of Object.entries(MCP_URL)) {
        try {
          const c = new McpClient(u, token);
          if (body.werkzeug && body.server === k) {
            aus[k] = await c.aufruf(String(body.werkzeug), body.argumente || {});
          } else {
            const w = await c.werkzeuge();
            aus[k] = w.map((x: any) => ({ name: x.name, beschreibung: String(x.description || '').slice(0, 300), eingabe: x.inputSchema }));
          }
        } catch (e) { aus[k] = { fehler: String(e instanceof Error ? e.message : e) }; }
      }
      return json(aus);
    }

    return json({ error: 'Unbekannte Aktion.' }, 400);
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500);
  }
});
