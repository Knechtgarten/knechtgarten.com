// Google-Nutzerverwaltung (Admin SDK) für die Gratis-Konten der Mitarbeitenden.
// Arbeitet nur im Ordner «Kostenlose Nutzer»: dort vergibt Google keine bezahlte Lizenz.
// Administratoren und Konten in anderen Ordnern werden nie angefasst.
export const CLIENT_ID = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';
export const GRATIS_OU = '/Kostenlose Nutzer';
export const DOMAIN = 'knechtgarten.ch';
const API = 'https://admin.googleapis.com/admin/directory/v1/users';

export const tokenTausch = async (felder: Record<string, string>) => {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ ...felder, client_id: CLIENT_ID, client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET')! }) });
  const t = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Google: ' + (t.error_description || t.error || r.status));
  return t;
};
// deno-lint-ignore no-explicit-any
export const adminToken = async (sb: any): Promise<string> => {
  const { data } = await sb.from('google_verbindung_admin').select('refresh_token').maybeSingle();
  if (!data) throw new Error('Die Google-Nutzerverwaltung ist noch nicht verbunden.');
  return (await tokenTausch({ refresh_token: data.refresh_token, grant_type: 'refresh_token' })).access_token;
};
// deno-lint-ignore no-explicit-any
const ruf = async (token: string, pfad: string, init: RequestInit = {}): Promise<{ status: number; d: any }> => {
  const r = await fetch(API + pfad, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  return { status: r.status, d: await r.json().catch(() => ({})) };
};
export const holeNutzer = async (token: string, schluessel: string) => {
  const { status, d } = await ruf(token, '/' + encodeURIComponent(schluessel));
  if (status === 404) return null;
  if (status !== 200) throw new Error('Google: ' + (d.error?.message || status));
  return d;
};
// deno-lint-ignore no-explicit-any
export const istGratis = (u: any) => u?.orgUnitPath === GRATIS_OU && !u.isAdmin && !u.isDelegatedAdmin;
export const legeAn = async (token: string, email: string, vorname: string, nachname: string, passwort: string) => {
  const { status, d } = await ruf(token, '', { method: 'POST', body: JSON.stringify({ primaryEmail: email, name: { givenName: vorname, familyName: nachname }, password: passwort, changePasswordAtNextLogin: false, orgUnitPath: GRATIS_OU }) });
  if (status >= 300) throw new Error('Google: ' + (d.error?.message || status));
  return d;
};
export const loesche = async (token: string, googleId: string) => {
  const u = await holeNutzer(token, googleId);
  if (!u) return; // schon weg
  if (!istGratis(u)) throw new Error('Dieses Google-Konto liegt nicht im Ordner «Kostenlose Nutzer» und wird darum nicht gelöscht.');
  const { status, d } = await ruf(token, '/' + encodeURIComponent(googleId), { method: 'DELETE' });
  if (status >= 300 && status !== 404) throw new Error('Google: ' + (d.error?.message || status));
};
export const setzePasswort = async (token: string, googleId: string, passwort: string) => {
  const u = await holeNutzer(token, googleId);
  if (!istGratis(u)) throw new Error('Dieses Google-Konto wird nicht über das Tool verwaltet. Bitte im Büro melden.');
  const { status, d } = await ruf(token, '/' + encodeURIComponent(googleId), { method: 'PATCH', body: JSON.stringify({ password: passwort, changePasswordAtNextLogin: false }) });
  if (status >= 300) throw new Error(/password/i.test(d.error?.message || '') ? 'Google nimmt dieses Passwort nicht an. Bitte ein anderes wählen.' : 'Google: ' + (d.error?.message || status));
};
