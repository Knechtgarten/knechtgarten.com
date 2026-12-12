// ============================================================================
// Google Workspace MCP (Gmail/Drive) – kleiner Client für Edge Functions.
// Ab 1.2.2027 müssen KI-Agenten Workspace über MCP statt REST abrufen
// (Workspace AI Tools Addendum). Transport: Streamable HTTP, JSON-RPC 2.0,
// Bearer = Access-Token des OAuth-Clients «KI-Agent (MCP)» (is_agentic).
// ============================================================================

export const MCP_URL = {
  gmail: 'https://gmailmcp.googleapis.com/mcp/v1',
  drive: 'https://drivemcp.googleapis.com/mcp/v1',
};

export const AGENT_SCOPES = [
  'openid', 'email',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/gmail.readonly',
];

// Access-Token aus einem Refresh-Token des KI-Clients holen.
export async function agentToken(refreshToken: string): Promise<string> {
  const id = Deno.env.get('GOOGLE_AGENT_CLIENT_ID'), secret = Deno.env.get('GOOGLE_AGENT_CLIENT_SECRET');
  if (!id || !secret) throw new Error('GOOGLE_AGENT_CLIENT_ID/SECRET ist serverseitig nicht gesetzt.');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ refresh_token: refreshToken, client_id: id, client_secret: secret, grant_type: 'refresh_token' }),
  });
  const t = await r.json();
  if (!r.ok) throw new Error('Google: ' + (t.error_description || t.error || r.status));
  return t.access_token;
}

// Antwort lesen: JSON oder SSE («data: {...}»), die Nachricht mit passender id nehmen.
async function leseAntwort(res: Response, id: number): Promise<any> {
  const typ = res.headers.get('content-type') || '';
  const text = await res.text();
  if (!res.ok) throw new Error(`MCP ${res.status}: ${text.slice(0, 300)}`);
  if (!text.trim()) return null;
  const nachrichten: any[] = [];
  if (typ.includes('text/event-stream')) {
    for (const block of text.split(/\r?\n\r?\n/)) {
      const daten = block.split(/\r?\n/).filter((z) => z.startsWith('data:')).map((z) => z.slice(5).trim()).join('\n');
      if (daten) { try { nachrichten.push(JSON.parse(daten)); } catch { /* egal */ } }
    }
  } else {
    const j = JSON.parse(text);
    nachrichten.push(...(Array.isArray(j) ? j : [j]));
  }
  const m = nachrichten.find((n) => n?.id === id) || nachrichten[nachrichten.length - 1];
  if (m?.error) throw new Error('MCP: ' + (m.error.message || JSON.stringify(m.error)).slice(0, 300));
  return m?.result;
}

export class McpClient {
  private sitzung = '';
  private bereit = false;
  private n = 0;
  constructor(private url: string, private token: string) {}

  private async post(body: any, mitAntwort: boolean): Promise<any> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
      'Authorization': 'Bearer ' + this.token,
      'MCP-Protocol-Version': '2025-06-18',
    };
    if (this.sitzung) headers['Mcp-Session-Id'] = this.sitzung;
    const res = await fetch(this.url, { method: 'POST', headers, body: JSON.stringify(body) });
    const s = res.headers.get('mcp-session-id'); if (s) this.sitzung = s;
    if (!mitAntwort) { await res.body?.cancel(); if (!res.ok && res.status !== 202) throw new Error('MCP ' + res.status); return null; }
    return leseAntwort(res, body.id);
  }

  async start(): Promise<void> {
    if (this.bereit) return;
    const id = ++this.n;
    await this.post({ jsonrpc: '2.0', id, method: 'initialize', params: {
      protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'knechtgarten-tools', version: '1.0' } } }, true);
    await this.post({ jsonrpc: '2.0', method: 'notifications/initialized' }, false).catch(() => {});
    this.bereit = true;
  }

  async werkzeuge(): Promise<any[]> {
    await this.start();
    const id = ++this.n;
    const r = await this.post({ jsonrpc: '2.0', id, method: 'tools/list', params: {} }, true);
    return r?.tools || [];
  }

  // Ruft ein Werkzeug auf; liefert { text, daten, fehler }.
  async aufruf(name: string, args: Record<string, unknown>): Promise<{ text: string; daten: any; fehler: boolean }> {
    await this.start();
    const id = ++this.n;
    const r = await this.post({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } }, true);
    const text = (r?.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n');
    let daten = r?.structuredContent ?? null;
    if (daten == null && text) { try { daten = JSON.parse(text); } catch { /* reiner Text */ } }
    return { text, daten, fehler: !!r?.isError };
  }
}
