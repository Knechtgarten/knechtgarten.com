// ============================================================================
// Knechtgarten-Tools - Gratis-Google-Konten der Mitarbeitenden (Cloud Identity Free)
//   { aktion: 'status' }                    verbunden? (Admin, Büro-Team)
//   { aktion: 'tauschen', code } / 'trennen'  Verbindung zur Nutzerverwaltung (nur Admin)
//   { aktion: 'erstellen', id, name, email }  Google-Konto im Ordner «Kostenlose Nutzer» anlegen,
//        Login im Tool auf die gleiche Adresse stellen (Platzhalter behält seine ID),
//        Einrichtungs-Link zurückgeben. Das Passwort wählt die Person selbst (Funktion «zugang»).
//   { aktion: 'entfernen', id }              Google-Konto löschen (beim Archivieren)
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';
import { adminToken, DOMAIN, holeNutzer, istGratis, legeAn, loesche, tokenTausch } from '../_shared/google-admin.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const zufall = (n = 32) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const sha256 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => b.toString(16).padStart(2, '0')).join('');
const SCOPE = 'https://www.googleapis.com/auth/admin.directory.user';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const als = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
    const { data: { user } } = await als.auth.getUser();
    if (!user) return json({ error: 'Nicht angemeldet.' }, 401);
    const { data: ich } = await als.from('benutzer').select('rolle,aktiv').eq('id', user.id).maybeSingle();
    if (ich?.aktiv === false || !['admin', 'buero_team'].includes(ich?.rolle || '')) return json({ error: 'Nur Admins und Büro-Team.' }, 403);
    const istAdmin = ich?.rolle === 'admin';
    const body = await req.json().catch(() => ({}));
    const sb = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!); // erst nach der Rollenprüfung

    if (body.aktion === 'status') {
      const { data } = await sb.from('google_verbindung_admin').select('email,aktualisiert_am').maybeSingle();
      return json({ verbunden: !!data, email: data?.email ?? null, seit: data?.aktualisiert_am ?? null });
    }
    if (body.aktion === 'tauschen' || body.aktion === 'trennen') {
      if (!istAdmin) return json({ error: 'Nur ein Admin kann die Verbindung ändern.' }, 403);
      if (body.aktion === 'trennen') {
        const { data } = await sb.from('google_verbindung_admin').select('refresh_token').maybeSingle();
        if (data) await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: data.refresh_token }) }).catch(() => {});
        await sb.from('google_verbindung_admin').delete().eq('id', true);
        return json({ verbunden: false });
      }
      const t = await tokenTausch({ code: String(body.code || ''), redirect_uri: 'postmessage', grant_type: 'authorization_code' });
      if (!String(t.scope || '').includes(SCOPE)) return json({ error: 'Die Erlaubnis für die Nutzerverwaltung fehlt. Bitte nochmals verbinden.' }, 400);
      if (!t.refresh_token) return json({ error: 'Google hat keine dauerhafte Erlaubnis geliefert. Bitte nochmals verbinden.' }, 400);
      await holeNutzer(t.access_token, 'probe-gibt-es-nicht@' + DOMAIN); // wirft, wenn Schnittstelle aus oder kein Google-Admin
      let email: string | null = null;
      try { email = JSON.parse(atob(String(t.id_token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || null; } catch { /* ohne Mail */ }
      const { error } = await sb.from('google_verbindung_admin').upsert({ id: true, benutzer_id: user.id, refresh_token: t.refresh_token, email, aktualisiert_am: new Date().toISOString() });
      if (error) return json({ error: error.message }, 500);
      return json({ verbunden: true, email });
    }

    if (body.aktion === 'erstellen') {
      const { data: b } = await sb.from('benutzer').select('id,email,anzeigename,name_dokumente,mail_dokumente,rolle,recht_gruppe_id,ist_platzhalter,ist_temporaer').eq('id', body.id).maybeSingle();
      if (!b) return json({ error: 'Person nicht gefunden.' }, 404);
      if (b.ist_temporaer) return json({ error: 'Temporäre brauchen kein Google-Konto.' }, 400);
      const { data: g } = b.recht_gruppe_id ? await sb.from('recht_gruppe').select('ist_admin').eq('id', b.recht_gruppe_id).maybeSingle() : { data: null };
      if (b.rolle === 'admin' || g?.ist_admin) return json({ error: 'Administratoren behalten ihr bezahltes Konto.' }, 400);
      const email = String(body.email || '').trim().toLowerCase();
      if (!new RegExp(`^[a-z0-9]+([.-][a-z0-9]+)+@${DOMAIN.replace('.', '\\.')}$`).test(email)) return json({ error: `Die Adresse muss vorname.nachname@${DOMAIN} heissen.` }, 400);
      const teile = String(b.name_dokumente || b.anzeigename || '').trim().split(/\s+/);
      if (teile.length < 2) return json({ error: 'Bitte zuerst Vor- und Nachnamen erfassen.' }, 400);
      const { data: belegt } = await sb.from('benutzer').select('id').eq('email', email).neq('id', b.id);
      if (belegt?.length) return json({ error: 'Diese Adresse hat schon jemand anderes.' }, 400);

      const token = await adminToken(sb);
      let u = await holeNutzer(token, email);
      if (u && !istGratis(u)) return json({ error: `${email} hat bei Google schon ein Konto mit Abo. Dieses zuerst in den Ordner «Kostenlose Nutzer» verschieben.` }, 400);
      if (u) { const { data: fremd } = await sb.from('benutzer_google').select('benutzer_id').eq('google_id', u.id).neq('benutzer_id', b.id); if (fremd?.length) return json({ error: 'Dieses Google-Konto gehört schon zu einer anderen Person.' }, 400); }
      else u = await legeAn(token, email, teile[0], teile.slice(1).join(' '), zufall(30));

      // Login im Tool auf die neue Adresse; eine private Adresse bleibt als Kontakt-Mail erhalten
      const alt = String(b.email || ''), privat = alt && !alt.toLowerCase().endsWith('@' + DOMAIN) && !b.mail_dokumente ? { mail_dokumente: alt } : {};
      const { error: be } = await sb.from('benutzer').update({ email, ...privat }).eq('id', b.id);
      if (be) return json({ error: be.message }, 500);
      if (b.ist_platzhalter) {
        await sb.from('benutzer_einladung').upsert({ email, erstellt_am: new Date().toISOString() }); // Freigabe für den Trigger
        const { error } = await sb.auth.admin.createUser({ id: b.id, email, email_confirm: true, password: zufall(24), app_metadata: { eingeladen: true } });
        if (error) return json({ error: 'Google-Konto erstellt, aber das Login im Tool nicht: ' + error.message }, 500);
      } else {
        const { error } = await sb.auth.admin.updateUserById(b.id, { email, email_confirm: true });
        if (error) return json({ error: 'Google-Konto erstellt, aber das Login im Tool nicht: ' + error.message }, 500);
      }
      const { error: ge } = await sb.from('benutzer_google').upsert({ benutzer_id: b.id, google_id: u.id, email, erstellt_am: new Date().toISOString(), passwort_am: null, geloescht_am: null });
      if (ge) return json({ error: ge.message }, 500);
      const schluessel = zufall();
      const { error: le } = await sb.from('benutzer_einrichtung').upsert({ benutzer_id: b.id, token_hash: await sha256(schluessel), gueltig_bis: new Date(Date.now() + 7 * 86400000).toISOString(), erstellt_am: new Date().toISOString() });
      if (le) return json({ error: le.message }, 500);
      return json({ ok: true, id: b.id, email, link: `${String(body.basis || 'https://knechtgarten.com').replace(/\/+$/, '')}/einrichten.html#t=${schluessel}` });
    }
    // Beim Archivieren: Google-Konto löschen (nur Ordner «Kostenlose Nutzer»; Google behält es 20 Tage zum Wiederherstellen)
    if (body.aktion === 'entfernen') {
      const { data: g } = await sb.from('benutzer_google').select('google_id').eq('benutzer_id', body.id).is('geloescht_am', null).maybeSingle();
      if (!g) return json({ ok: true });
      await loesche(await adminToken(sb), g.google_id);
      const { error } = await sb.from('benutzer_google').update({ geloescht_am: new Date().toISOString() }).eq('benutzer_id', body.id);
      if (error) return json({ error: error.message }, 500);
      await sb.from('benutzer_einrichtung').delete().eq('benutzer_id', body.id);
      return json({ ok: true });
    }
    return json({ error: 'Unbekannte Aktion.' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
