// Temporäre und Schnupperlernende (DB-Funktion ist_extern) dürfen keine Kundendaten aus Easybill & Co. abrufen.
// true = gesperrt. Aufrufe ohne Benutzer (Cron, Service-Role) sind nicht betroffen.
export async function istExtern(req: Request): Promise<boolean> {
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/ist_extern', { method: 'POST', body: '{}',
    headers: { 'Content-Type': 'application/json', apikey: Deno.env.get('SUPABASE_ANON_KEY')!, Authorization: req.headers.get('Authorization') || '' } });
  return !r.ok || (await r.json()) !== false;
}
