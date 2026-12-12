// ============================================================================
// Dokumenten-Suche - Phase 3: KI-Ebene.
//
// Anders als Phase 2 (1:1-Weiterleitung des Suchbegriffs) leitet Claude hier
// aus der Nutzerfrage selbst passende Drive-/Gmail-Suchanfragen ab (kann
// mehrere, mit Synonymen/verwandten Begriffen), sichtet die Treffer und
// liefert eine bewertete, begruendete Liste zurueck ("Hohe/Moegliche
// Uebereinstimmung", warum gefunden, vermutete Dokumentart) - genau der
// Unterschied zur reinen Stichwortsuche, um den es beim ganzen Projekt geht.
//
// Ablauf: Claude bekommt zwei Werkzeuge (drive_suchen, gmail_suchen) und ruft
// sie selbst auf (Tool-Use-Schleife, max. 4 Runden als Sicherheitsbremse),
// bis es genug gesehen hat, dann liefert es ueber ein drittes Werkzeug
// (ergebnisse_liefern) die fertige Bewertung. Die eigentlichen Metadaten
// (Titel/Link/Datum/Dateityp) uebernehmen wir NICHT aus Claudes Antwort,
// sondern holen sie anhand der von Claude referenzierten ID aus den echten,
// zuvor gesammelten Google-Rohtreffern - damit kann die KI keinen Link
// verfaelschen oder erfinden, nur auswaehlen/bewerten/begruenden.
//
// PEAX ist weiterhin NICHT Teil dieser Function (kein API-Zugang) - siehe
// Projekt-Notiz. Die Erweiterung oeffnet PEAX' eigene Suche separat.
// ============================================================================

import { createClient } from 'npm:@supabase/supabase-js@2';
import { MCP_URL, McpClient } from '../_shared/google-mcp.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// Oeffentliche Client-ID (unproblematisch im Code der Erweiterung) - fuer den
// serverseitigen Token-Austausch/-Refresh hier zusaetzlich gebraucht, siehe
// oauthAction-Handling in Deno.serve weiter unten.
const GOOGLE_CLIENT_ID_ALT = '689526517764-f2727pi1nglt5lkbttec3ssjqkgl47k5.apps.googleusercontent.com';

async function googleTokenRequest(params: Record<string, string>) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error_description || data?.error || `Google-Token-Fehler (${res.status})`);
  return data;
}

interface RohTreffer {
  quelle: 'drive' | 'gmail';
  id: string;
  titel: string;
  snippet: string;
  datum: string | null;
  link: string;
  dateityp?: string;
  vorschauBild?: string;
  // Nur Gmail: ID des ersten PDF-Anhangs (fuer die scharfe Vorschau im
  // Seitenpanel - Rohbytes werden dort direkt per Gmail-API geholt).
  anhangId?: string;
  anhangDateiname?: string;
  // Nur Gmail, nur wenn KEIN PDF-Anhang gefunden wurde: der volle Mailtext
  // (statt nur des kurzen Snippets), damit die Vorschau im Seitenpanel bei
  // reinen Text-Mails auch etwas Sinnvolles zeigen kann.
  mailInhalt?: string;
  // Nur Gmail: Absendername/-adresse - Gmails eigene Suche findet Treffer
  // genauso im Absendernamen (z.B. Firmenname) wie im Betreff oder Text, aber
  // ohne diesen Wert wuesste Claude gar nicht, WARUM eine Mail gefunden wurde,
  // wenn weder Betreff noch der kurze Snippet den Suchbegriff enthalten.
  absender?: string;
}

// Google-Drive-Suchsyntax verlangt Escaping von Apostrophen im Suchbegriff.
function escapeDriveQuery(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

// Drive liefert das Vorschaubild standardmaessig sehr klein (~220px, endet
// auf "=s220") - fuer die Lightbox-Grossansicht viel zu unscharf. Dieselbe
// Bild-Adresse akzeptiert aber eine deutlich groessere Grioesenangabe, ohne
// dass ein zusaetzlicher API-Aufruf noetig ist.
function vergroessereThumbnail(url?: string): string | undefined {
  if (!url) return undefined;
  return /=s\d+$/.test(url) ? url.replace(/=s\d+$/, '=s1600') : `${url}=s1600`;
}

// Dateiformat-Filter (Erweiterung: "Alle"/PDF/Google Docs/Google Sheets/Mail/
// Bild) - fuer Drive als harte mimeType-Bedingung, fuer Gmail als Anhang-
// Dateiendungs-Hinweis (siehe sucheGmail). "mail" selbst betrifft nur Gmail
// (der Mailinhalt zaehlt dort immer, unabhaengig von Anhaengen).
const DRIVE_MIME_BEDINGUNG: Record<string, string> = {
  pdf: "mimeType = 'application/pdf'",
  docs: "mimeType = 'application/vnd.google-apps.document'",
  sheets: "mimeType = 'application/vnd.google-apps.spreadsheet'",
  bild: "mimeType contains 'image/'",
};
const GMAIL_DATEIENDUNGEN: Record<string, string[]> = {
  pdf: ['pdf'],
  docs: ['doc', 'docx'],
  sheets: ['xls', 'xlsx'],
  bild: ['jpg', 'jpeg', 'png'],
};

async function sucheDrive(begriff: string, token: string, zeitraumVon?: string, zeitraumBis?: string, dateiformate?: string[]): Promise<RohTreffer[]> {
  const bedingungen = [`fullText contains '${escapeDriveQuery(begriff)}'`, 'trashed = false'];
  if (zeitraumVon) bedingungen.push(`modifiedTime >= '${zeitraumVon}'`);
  if (zeitraumBis) bedingungen.push(`modifiedTime <= '${zeitraumBis}'`);
  if (dateiformate?.length) {
    const mimeBedingungen = dateiformate.map((f) => DRIVE_MIME_BEDINGUNG[f]).filter(Boolean);
    // Wurden ausschliesslich Formate gewaehlt, die es in Drive gar nicht geben
    // kann (aktuell nur "mail"), gibt es absichtlich keine Drive-Treffer.
    if (!mimeBedingungen.length) return [];
    bedingungen.push(`(${mimeBedingungen.join(' or ')})`);
  }
  const params = new URLSearchParams({
    q: bedingungen.join(' and '),
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink,thumbnailLink)',
    pageSize: '10',
  });
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Drive-Suche fehlgeschlagen (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return (data.files || []).map((f: any) => ({
    quelle: 'drive' as const,
    id: f.id,
    titel: f.name,
    snippet: '',
    datum: f.modifiedTime ?? null,
    link: f.webViewLink,
    dateityp: f.mimeType,
    // Google generiert bei den meisten Dateitypen (PDF/Bild/Docs/Sheets) ein
    // Vorschaubild - reicht fuer eine schnelle Ansicht, ohne die eigentliche
    // Datei/den Tab zu wechseln. Braucht eine aktive Google-Session im
    // Browser zum Laden (kein separater API-Aufruf, einfacher <img src>).
    vorschauBild: vergroessereThumbnail(f.thumbnailLink),
  }));
}

// Base64url (Gmail-Format) -> Bytes.
function base64UrlZuBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// Gmail verschachtelt MIME-Teile mehrstufig (z.B. bei weitergeleiteten Mails
// steckt der eigentliche Anhang oft eine oder mehrere Ebenen tiefer, unter
// einem multipart/mixed- oder message/rfc822-Teil) - deshalb rekursiv statt
// nur die oberste Ebene absuchen.
function findeAlleTeile(teile: any[]): any[] {
  const ergebnis: any[] = [];
  for (const teil of teile || []) {
    ergebnis.push(teil);
    if (teil.parts) ergebnis.push(...findeAlleTeile(teil.parts));
  }
  return ergebnis;
}

function entferneHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

// Vollen Mailtext (nicht nur das kurze Snippet) aus der Payload-Struktur
// holen - bevorzugt text/plain, sonst text/html (Tags grob entfernt). Nur
// fuer Mails OHNE PDF-Anhang gedacht (siehe sucheGmail), damit die Vorschau
// im Seitenpanel bei reinen Text-Mails trotzdem etwas Sinnvolles zeigt.
function extrahiereMailText(payload: any): string {
  if (!payload) return '';
  if (payload.body?.data && (payload.mimeType === 'text/plain' || payload.mimeType === 'text/html')) {
    const text = new TextDecoder().decode(base64UrlZuBytes(payload.body.data));
    return payload.mimeType === 'text/html' ? entferneHtmlTags(text) : text;
  }
  const teile = findeAlleTeile(payload.parts || []);
  const plain = teile.find((p) => p.mimeType === 'text/plain' && p.body?.data);
  if (plain) return new TextDecoder().decode(base64UrlZuBytes(plain.body.data));
  const html = teile.find((p) => p.mimeType === 'text/html' && p.body?.data);
  if (html) return entferneHtmlTags(new TextDecoder().decode(base64UrlZuBytes(html.body.data)));
  return '';
}

async function sucheGmail(begriff: string, token: string, zeitraumVon?: string, zeitraumBis?: string, papierkorbSpam = false, dateiformate?: string[]): Promise<RohTreffer[]> {
  let gmailQuery = begriff;
  if (zeitraumVon) gmailQuery += ` after:${zeitraumVon.slice(0, 10).replace(/-/g, '/')}`;
  if (zeitraumBis) gmailQuery += ` before:${zeitraumBis.slice(0, 10).replace(/-/g, '/')}`;
  if (papierkorbSpam) gmailQuery += ' in:anywhere';
  if (dateiformate?.length && !dateiformate.includes('mail')) {
    const endungen = [...new Set(dateiformate.flatMap((f) => GMAIL_DATEIENDUNGEN[f] || []))];
    gmailQuery += endungen.length
      ? ` has:attachment (${endungen.map((e) => `filename:${e}`).join(' OR ')})`
      : ' has:attachment';
  }
  // 30 statt vorher 10: Claude sieht sonst nur die obersten 10 Gmail-Treffer
  // und uebersieht dadurch Mails, bei denen der Suchbegriff nur im Text
  // (nicht Betreff/Anhang) vorkommt, wenn es insgesamt viele Treffer gibt.
  const listParams = new URLSearchParams({ q: gmailQuery, maxResults: '30' });
  const listRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${listParams}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!listRes.ok) throw new Error(`Gmail-Suche fehlgeschlagen (${listRes.status}): ${await listRes.text()}`);
  const liste = await listRes.json();
  const ids: string[] = (liste.messages || []).map((m: any) => m.id);

  const details = await Promise.all(ids.map(async (id) => {
    // "full" statt "metadata" - liefert zusaetzlich die MIME-Teile-Struktur
    // (Dateiname/attachmentId pro Anhang), OHNE die eigentlichen Anhang-Bytes
    // mitzuladen (die kommen nur ueber einen separaten Aufruf - siehe
    // Anhang-Vorschau im Seitenpanel). Noetig fuer die scharfe PDF-Anhang-
    // Vorschau (attachmentId muss bekannt sein).
    const params = new URLSearchParams({ format: 'full' });
    const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const msg = await res.json();
    const betreff = msg.payload?.headers?.find((h: any) => h.name === 'Subject')?.value || '(kein Betreff)';
    const absender = msg.payload?.headers?.find((h: any) => h.name === 'From')?.value || '';
    const pdfAnhang = findeAlleTeile(msg.payload?.parts || []).find(
      (p: any) => p.mimeType === 'application/pdf' && p.body?.attachmentId,
    );
    // Gmails eigener "snippet" ist nur der Textanfang (~100 Zeichen) - ein
    // Treffer weiter unten in der Mail (z.B. in der Signatur/Fusszeile, wie
    // eine Firmenbezeichnung) taucht darin oft gar nicht auf. Deshalb den
    // echten Mailtext IMMER auslesen (kostet keinen weiteren API-Aufruf, die
    // Mail ist ja schon geladen) und Claude einen laengeren Ausschnitt davon
    // mitgeben - unabhaengig davon, ob ein PDF-Anhang existiert.
    const mailText = extrahiereMailText(msg.payload);
    const snippet = [msg.snippet || '', mailText ? mailText.slice(0, 600) : ''].filter(Boolean).join(' … ');
    return {
      quelle: 'gmail' as const,
      id: msg.id,
      titel: betreff,
      snippet,
      datum: msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : null,
      link: `https://mail.google.com/mail/u/0/#all/${msg.id}`,
      anhangId: pdfAnhang?.body?.attachmentId || undefined,
      anhangDateiname: pdfAnhang?.filename || undefined,
      absender: absender || undefined,
      // Immer mitgeben, auch wenn ein PDF-Anhang existiert - manchmal ist der
      // Mailtext genauso wichtig wie der Anhang. Das Seitenpanel zeigt in dem
      // Fall beides ueber einen Umschalter "Anhang/Mailtext" an, statt eins
      // von beidem zu verstecken.
      mailInhalt: mailText ? mailText.slice(0, 4000) : undefined,
    };
  }));
  return details.filter((d): d is RohTreffer => d !== null);
}

// ---------------------------------------------------------------------------
// Google MCP (ab Erweiterung 0.36.0, Client «KI-Agent»): gleiche Treffer wie
// oben, aber Drive/Gmail über Googles MCP-Server (Pflicht ab 1.2.2027).
// ---------------------------------------------------------------------------
async function mcpDaten(c: McpClient, name: string, args: Record<string, unknown>): Promise<any> {
  const r = await c.aufruf(name, args);
  if (r.fehler) throw new Error(`${name}: ${r.text.slice(0, 300)}`);
  return r.daten ?? {};
}

async function sucheDriveMcp(c: McpClient, begriff: string, zeitraumVon?: string, zeitraumBis?: string, dateiformate?: string[]): Promise<RohTreffer[]> {
  const bedingungen = [`fullText contains '${escapeDriveQuery(begriff)}'`, 'trashed = false'];
  if (zeitraumVon) bedingungen.push(`modifiedTime >= '${zeitraumVon}'`);
  if (zeitraumBis) bedingungen.push(`modifiedTime <= '${zeitraumBis}'`);
  if (dateiformate?.length) {
    const mimeBedingungen = dateiformate.map((f) => DRIVE_MIME_BEDINGUNG[f]).filter(Boolean);
    if (!mimeBedingungen.length) return [];
    bedingungen.push(`(${mimeBedingungen.join(' or ')})`);
  }
  const d = await mcpDaten(c, 'search_files', { query: bedingungen.join(' and '), pageSize: 10, excludeContentSnippets: true });
  return (d.files || []).map((f: any) => ({
    quelle: 'drive' as const,
    id: f.id,
    titel: f.title,
    snippet: '',
    datum: f.modifiedTime ?? null,
    link: f.viewUrl || `https://drive.google.com/file/d/${f.id}/view`,
    dateityp: f.mimeType,
    // MCP liefert kein thumbnailLink – Drive-Vorschau über die Datei-ID (braucht Google-Session im Browser)
    vorschauBild: f.mimeType === 'application/vnd.google-apps.folder' ? undefined : `https://drive.google.com/thumbnail?id=${f.id}&sz=w1600`,
  }));
}

async function sucheGmailMcp(c: McpClient, begriff: string, zeitraumVon?: string, zeitraumBis?: string, papierkorbSpam = false, dateiformate?: string[]): Promise<RohTreffer[]> {
  let gmailQuery = begriff;
  if (zeitraumVon) gmailQuery += ` after:${zeitraumVon.slice(0, 10).replace(/-/g, '/')}`;
  if (zeitraumBis) gmailQuery += ` before:${zeitraumBis.slice(0, 10).replace(/-/g, '/')}`;
  if (papierkorbSpam) gmailQuery += ' in:anywhere';
  if (dateiformate?.length && !dateiformate.includes('mail')) {
    const endungen = [...new Set(dateiformate.flatMap((f) => GMAIL_DATEIENDUNGEN[f] || []))];
    gmailQuery += endungen.length
      ? ` has:attachment (${endungen.map((e) => `filename:${e}`).join(' OR ')})`
      : ' has:attachment';
  }
  const liste = await mcpDaten(c, 'search_threads', { query: gmailQuery, pageSize: 25, includeTrash: !!papierkorbSpam });
  // pro Thread die neueste Nachricht
  const ids: string[] = (liste.threads || []).map((th: any) => {
    const m = [...(th.messages || [])].sort((a: any, b: any) => Number(b.internalDate || 0) - Number(a.internalDate || 0))[0];
    return m?.id || th.id;
  }).filter(Boolean);
  const details = await Promise.all(ids.map(async (id) => {
    try {
      const msg = await mcpDaten(c, 'get_message', { messageId: id, messageFormat: 'FULL_CONTENT' });
      const mailText = String(msg.plaintextBody || '') || (msg.htmlBody ? entferneHtmlTags(String(msg.htmlBody)) : '');
      const pdf = (msg.attachments || []).find((a: any) => a.mimeType === 'application/pdf' && a.id);
      const snippet = [msg.snippet || '', mailText ? mailText.slice(0, 600) : ''].filter(Boolean).join(' … ');
      return {
        quelle: 'gmail' as const,
        id: msg.id,
        titel: msg.subject || '(kein Betreff)',
        snippet,
        datum: msg.internalDate ? new Date(Number(msg.internalDate)).toISOString() : (msg.date ?? null),
        link: `https://mail.google.com/mail/u/0/#all/${msg.id}`,
        anhangId: pdf?.id || undefined,
        anhangDateiname: pdf?.filename || undefined,
        absender: msg.sender || undefined,
        mailInhalt: mailText ? mailText.slice(0, 4000) : undefined,
      } as RohTreffer;
    } catch { return null; }
  }));
  return details.filter((d): d is RohTreffer => d !== null);
}

// ---------------------------------------------------------------------------
// Claude-Orchestrierung
// ---------------------------------------------------------------------------
const TOOLS = [
  {
    name: 'drive_suchen',
    description: 'Durchsucht Google Drive (Dateiname + Inhalt) nach einem Begriff. Mehrfach mit verschiedenen Formulierungen/Synonymen aufrufbar.',
    input_schema: {
      type: 'object',
      properties: { begriff: { type: 'string', description: 'Suchbegriff, moeglichst spezifisch (z.B. Firmenname, Artikelbezeichnung, Aktenzeichen).' } },
      required: ['begriff'],
    },
  },
  {
    name: 'gmail_suchen',
    description: 'Durchsucht Gmail (Betreff, Mailtext, Absender) nach einem Begriff. Mehrfach mit verschiedenen Formulierungen/Synonymen aufrufbar.',
    input_schema: {
      type: 'object',
      properties: { begriff: { type: 'string', description: 'Suchbegriff, moeglichst spezifisch.' } },
      required: ['begriff'],
    },
  },
  {
    name: 'ergebnisse_liefern',
    description: 'Schliesst die Suche ab und liefert die bewertete Ergebnisliste. Erst aufrufen, wenn genug gesucht wurde (meist 1-4 Suchaufrufe reichen).',
    input_schema: {
      type: 'object',
      properties: {
        bewertungen: {
          type: 'array',
          description: 'Nur tatsaechlich relevante Treffer aus den vorherigen Suchergebnissen, beste Uebereinstimmung zuerst.',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Die id des Treffers, exakt wie im Suchergebnis erhalten.' },
              quelle: { type: 'string', enum: ['drive', 'gmail'] },
              uebereinstimmung: { type: 'string', enum: ['hoch', 'moeglich'] },
              begruendung: { type: 'string', description: 'Kurz, 1 Satz: warum dieser Treffer passt (welcher Begriff/Kontext gefunden wurde).' },
              dokumentart: { type: 'string', description: 'Beste Vermutung aus der mitgegebenen Liste erlaubter Dokumentarten, oder leer lassen falls nicht erkennbar.' },
            },
            required: ['id', 'quelle', 'uebereinstimmung', 'begruendung'],
          },
        },
      },
      required: ['bewertungen'],
    },
  },
];

function baueSystemPrompt(dokumentarten: string[], suchgenauigkeit: string, dokumentartenFilter?: string[]): string {
  const genauigkeitsHinweis = {
    genau: 'Suchgenauigkeit "Genau": nutze ausschliesslich den exakten, vom Nutzer eingegebenen Begriff woertlich, keine Synonyme oder verwandte Begriffe erfinden.',
    teilwort: 'Suchgenauigkeit "Teilwort": der Begriff darf auch als Teil eines laengeren Worts vorkommen (z.B. "Technik" in "Gartentechnik") - trotzdem nah am Wortlaut bleiben, keine Synonyme.',
    sinngemaess: 'Suchgenauigkeit "Sinngemaess": denk aktiv mit - leite aus der Frage mehrere sinnvolle Suchbegriffe ab (Synonyme, Firmennamen, Artikelbezeichnungen, naheliegende Umformulierungen), nicht nur den Wortlaut der Frage 1:1 verwenden.',
  }[suchgenauigkeit] || '';

  return `Du hilfst einer Gartenbau-Firma (Knechtgarten), Dokumente in Google Drive und Gmail zu finden.
Die Nutzerin/der Nutzer beschreibt, was sie/er sucht - oft ungenau oder nur ungefaehr erinnert (z.B. "das Angebot fuer den Spezialkleber, weiss nicht mehr von welchem Lieferanten").

${genauigkeitsHinweis}

Vorgehen:
1. Rufe drive_suchen und/oder gmail_suchen mit gut gewaehlten Suchbegriffen auf (nicht zwingend beide Quellen, nur wo sinnvoll).
2. Bei Bedarf mit anderen Begriffen nochmal suchen, wenn die ersten Treffer nicht ueberzeugen. Insgesamt reichen normalerweise 1-4 Suchaufrufe.
3. Wenn du genug gesehen hast, rufe ergebnisse_liefern auf. Nimm dort NUR Treffer auf, die wirklich zur Anfrage passen (nicht die komplette Rohliste durchreichen). Bewerte jeden Treffer ehrlich: "hoch" nur wenn du dir wirklich sicher bist, sonst "moeglich". Bei Gmail-Treffern zaehlt ein Treffer im Betreff, im Absendernamen (z.B. Firmenname) oder irgendwo im Mailtext (auch in einer Signatur/Fusszeile am Ende, nicht nur am Anfang) gleich viel - werte das gleichwertig, auch wenn der eigentliche PDF-Anhang den Suchbegriff gar nicht enthaelt.
4. Erlaubte Dokumentarten fuer das Feld "dokumentart" (nur wenn eindeutig erkennbar, sonst weglassen): ${dokumentarten.join(', ') || '(keine Liste hinterlegt)'}.
${dokumentartenFilter?.length ? `5. WICHTIG: Der Nutzer hat den Vorab-Filter "Dokumentart" auf folgende Arten eingeschraenkt: ${dokumentartenFilter.join(', ')}. Nimm in ergebnisse_liefern NUR Treffer auf, die eindeutig zu einer dieser Arten gehoeren, und setze das Feld "dokumentart" bei diesen Treffern immer entsprechend (nicht leer lassen). Alles andere weglassen, auch wenn es sonst thematisch passen wuerde.` : ''}

Antworte ausschliesslich durch Werkzeug-Aufrufe, keinen Fliesstext.`;
}

// "Schnell" (Haiku) / "Ausfuehrlich" (Sonnet) - Umschalter in der Erweiterung.
// Haiku ist spuerbar schneller, aber etwas weniger differenziert bei
// kniffligen Bewertungen - bewusster Geschwindigkeit/Guete-Kompromiss, den
// die Mitarbeiterin/der Mitarbeiter selbst waehlt, nicht wir festlegen.
const MODELL_MAP: Record<string, string> = {
  haiku: 'claude-haiku-4-5-20251001',
  sonnet: 'claude-sonnet-5',
};

async function rufeClaudeMitTools(system: string, messages: any[], modell: string) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') ?? '',
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: modell,
      max_tokens: 2000,
      system,
      tools: TOOLS,
      messages,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Anthropic-Fehler (${res.status})`);
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // GET: liefert die admin-gepflegte Dokumentarten-Liste (Vorab-Filter) und
  // die bestehende Lieferanten-Liste aus dem Offertentool (fuer die
  // Datalist-Vorschlaege beim Lieferant-Feld) - kein Google-Login noetig.
  if (req.method === 'GET') {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const [
      { data: arten, error: artenError },
      { data: lieferanten, error: lieferantenError },
      { data: urlZuordnung, error: urlZuordnungError },
      { data: einstellungen, error: einstellungenError },
    ] = await Promise.all([
      sb.from('dokumentensuche_dokumentart').select('name').eq('aktiv', true).order('sortierung'),
      sb.from('lieferant').select('name').is('archiviert_am', null).order('name'),
      sb.from('dokumentensuche_url_zuordnung').select('url_muster, standard_tab').eq('aktiv', true).order('sortierung'),
      sb.from('dokumentensuche_einstellungen').select('standard_tab_fallback').limit(1).maybeSingle(),
    ]);
    if (artenError) return json({ error: artenError.message }, 500);
    if (lieferantenError) return json({ error: lieferantenError.message }, 500);
    if (urlZuordnungError) return json({ error: urlZuordnungError.message }, 500);
    if (einstellungenError) return json({ error: einstellungenError.message }, 500);
    return json({
      dokumentarten: (arten || []).map((d: any) => d.name),
      lieferanten: (lieferanten || []).map((l: any) => l.name),
      urlZuordnung: (urlZuordnung || []).map((u: any) => ({ urlMuster: u.url_muster, tab: u.standard_tab })),
      standardTabFallback: einstellungen?.standard_tab_fallback || 'alle',
    });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Ungueltiger Request-Body (JSON erwartet).' }, 400);
  }

  // Kuerzel fuer die Erweiterung (Text-Ersetzung wie Text Blaze): alle
  // Kurzinfos aus dem Nachschlagewerk mit Kuerzel. Enthaelt IBAN & Co., darum
  // nur fuer ein angemeldetes @knechtgarten.ch-Google-Konto. Die Adresse holen
  // wir ueber das Gmail-Profil, weil die Erweiterung nur Drive-/Gmail-Scopes
  // hat (kein separater "email"-Scope noetig, keine Neuanmeldung).
  if (body?.aktion === 'kurzinfos') {
    const token = body.googleAccessToken;
    if (!token || typeof token !== 'string') return json({ error: 'googleAccessToken fehlt.' }, 400);
    let email = '';
    if (body.client === 'ki') {
      // KI-Client: Adresse aus dem Token (Scope email), kein Gmail-REST-Aufruf
      const ti = await fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token));
      if (!ti.ok) return json({ error: 'Google-Anmeldung ungueltig oder abgelaufen.' }, 401);
      email = String((await ti.json())?.email || '').toLowerCase();
    } else {
      const profilRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!profilRes.ok) return json({ error: 'Google-Anmeldung ungueltig oder abgelaufen.' }, 401);
      const profil = await profilRes.json();
      email = String(profil?.emailAddress || '').toLowerCase();
    }
    if (!email.endsWith('@knechtgarten.ch')) return json({ error: 'Nur fuer @knechtgarten.ch-Konten.' }, 403);

    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data, error } = await sb
      .from('wissen_eintrag')
      .select('kuerzel, wert, wissen_kategorie!inner(art)')
      .eq('wissen_kategorie.art', 'kurz')
      .not('kuerzel', 'is', null)
      .is('archiviert_am', null);
    if (error) return json({ error: error.message }, 500);
    return json({
      kuerzel: (data || [])
        .filter((e: any) => String(e.kuerzel).trim() && e.wert != null)
        .map((e: any) => ({ kuerzel: String(e.kuerzel).trim(), wert: e.wert })),
    });
  }

  // OAuth-Token-Austausch/-Erneuerung fuer die Erweiterung (Authorization-Code
  // + PKCE + Refresh-Token statt des frueheren Implicit-Grant-Tokens, das nach
  // ~1h ohne Erneuerungsmoeglichkeit ablief und ein woechentliches "Mit Google
  // verbinden" erzwang). Das Google-Client-Secret bleibt ausschliesslich hier
  // serverseitig (GOOGLE_CLIENT_SECRET), nie im Code der Erweiterung.
  if (body?.oauthAction === 'exchange' || body?.oauthAction === 'refresh') {
    // Ab Erweiterung 0.36.0 (client: 'ki') eigener OAuth-Client «KI-Agent» (MCP-Pflicht ab 1.2.2027)
    const ki = body.client === 'ki';
    const GOOGLE_CLIENT_ID = ki ? (Deno.env.get('GOOGLE_AGENT_CLIENT_ID') ?? '') : GOOGLE_CLIENT_ID_ALT;
    const clientSecret = Deno.env.get(ki ? 'GOOGLE_AGENT_CLIENT_SECRET' : 'GOOGLE_CLIENT_SECRET');
    if (!clientSecret || !GOOGLE_CLIENT_ID) return json({ error: 'Google-Client ist serverseitig nicht eingerichtet.' }, 500);
    try {
      if (body.oauthAction === 'exchange') {
        const { code, codeVerifier, redirectUri } = body;
        if (!code || !codeVerifier || !redirectUri) return json({ error: 'code/codeVerifier/redirectUri fehlt.' }, 400);
        const data = await googleTokenRequest({
          code,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code_verifier: codeVerifier,
        });
        return json({ accessToken: data.access_token, expiresIn: data.expires_in, refreshToken: data.refresh_token });
      } else {
        const { refreshToken } = body;
        if (!refreshToken) return json({ error: 'refreshToken fehlt.' }, 400);
        const data = await googleTokenRequest({
          refresh_token: refreshToken,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
        });
        return json({ accessToken: data.access_token, expiresIn: data.expires_in });
      }
    } catch (e) {
      return json({ error: String(e instanceof Error ? e.message : e) }, 400);
    }
  }

  const {
    query, mitarbeiterEmail, googleAccessToken, quellen, zeitraumVon, zeitraumBis, papierkorbSpam,
    suchgenauigkeit, maxRunden, kunde, lieferant, dokumentarten: dokumentartenFilter, dateiformate, modell,
  } = body ?? {};
  if (!query || typeof query !== 'string') return json({ error: 'query fehlt.' }, 400);
  if (!mitarbeiterEmail || typeof mitarbeiterEmail !== 'string') return json({ error: 'mitarbeiterEmail fehlt.' }, 400);
  if (!googleAccessToken || typeof googleAccessToken !== 'string') return json({ error: 'googleAccessToken fehlt.' }, 400);
  if (!Deno.env.get('ANTHROPIC_API_KEY')) return json({ error: 'ANTHROPIC_API_KEY ist serverseitig nicht gesetzt.' }, 500);

  const gewuenschteQuellen: string[] = Array.isArray(quellen) && quellen.length ? quellen : ['drive', 'gmail'];
  const genauigkeit = ['genau', 'teilwort', 'sinngemaess'].includes(suchgenauigkeit) ? suchgenauigkeit : 'sinngemaess';
  const modellName = MODELL_MAP[modell as string] || MODELL_MAP.sonnet;

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  let dokumentarten: string[] = [];
  try {
    const { data } = await sb.from('dokumentensuche_dokumentart').select('name').eq('aktiv', true).order('sortierung');
    dokumentarten = (data || []).map((d: any) => d.name);
  } catch (e) {
    console.error('Dokumentarten-Abfrage fehlgeschlagen:', e);
  }

  // Erweiterung ab 0.36.0 meldet client 'ki': Token vom KI-Client → Suche über MCP
  const viaMcp = body?.client === 'ki';
  const mcpDrive = viaMcp ? new McpClient(MCP_URL.drive, googleAccessToken) : null;
  const mcpGmail = viaMcp ? new McpClient(MCP_URL.gmail, googleAccessToken) : null;

  const gesehen = new Map<string, RohTreffer>();
  const suchschritte: { quelle: string; begriff: string }[] = [];
  const fehler: string[] = [];

  async function fuehreToolAus(name: string, input: any): Promise<string> {
    try {
      let treffer: RohTreffer[] = [];
      if (name === 'drive_suchen' && gewuenschteQuellen.includes('drive')) {
        treffer = mcpDrive
          ? await sucheDriveMcp(mcpDrive, input.begriff, zeitraumVon, zeitraumBis, dateiformate)
          : await sucheDrive(input.begriff, googleAccessToken, zeitraumVon, zeitraumBis, dateiformate);
        suchschritte.push({ quelle: 'drive', begriff: input.begriff });
      } else if (name === 'gmail_suchen' && gewuenschteQuellen.includes('gmail')) {
        treffer = mcpGmail
          ? await sucheGmailMcp(mcpGmail, input.begriff, zeitraumVon, zeitraumBis, !!papierkorbSpam, dateiformate)
          : await sucheGmail(input.begriff, googleAccessToken, zeitraumVon, zeitraumBis, !!papierkorbSpam, dateiformate);
        suchschritte.push({ quelle: 'gmail', begriff: input.begriff });
      } else {
        return 'Diese Quelle ist fuer diese Suche nicht ausgewaehlt.';
      }
      for (const t of treffer) gesehen.set(`${t.quelle}:${t.id}`, t);
      if (!treffer.length) return 'Keine Treffer.';
      return treffer.map((t) => `id=${t.id} | ${t.titel}${t.absender ? ' | Von: ' + t.absender : ''}${t.snippet ? ' | ' + t.snippet : ''} | ${t.datum ?? ''}`).join('\n');
    } catch (e) {
      const msg = String(e instanceof Error ? e.message : e);
      fehler.push(msg);
      return `Fehler: ${msg}`;
    }
  }

  const dokumentartenFilterListe: string[] | undefined = Array.isArray(dokumentartenFilter) && dokumentartenFilter.length ? dokumentartenFilter : undefined;
  const system = baueSystemPrompt(dokumentarten, genauigkeit, dokumentartenFilterListe);

  const kundeHinweis = typeof kunde === 'string' && kunde.trim()
    ? `\nZusatzhinweis: Der gesuchte Kunde ist "${kunde.trim()}" - beziehe das stark in Suche und Bewertung ein, werte Treffer ohne erkennbaren Bezug dazu als hoechstens "moeglich".`
    : '';

  // Lieferant: falls er in der bestehenden Lieferanten-Tabelle des
  // Offertentools gefunden wird, dessen hinterlegte E-Mail-Adressen als
  // gezielten Gmail-Suchhinweis mitgeben - praeziser als nur der Firmenname.
  let lieferantHinweis = '';
  if (typeof lieferant === 'string' && lieferant.trim()) {
    let emails: string[] = [];
    try {
      const { data: lieferantRow } = await sb.from('lieferant')
        .select('name, kontaktdaten')
        .ilike('name', `%${lieferant.trim()}%`)
        .is('archiviert_am', null)
        .limit(1)
        .maybeSingle();
      emails = (lieferantRow?.kontaktdaten as any)?.emails || [];
    } catch (e) {
      console.error('Lieferanten-Nachschlag fehlgeschlagen:', e);
    }
    lieferantHinweis = emails.length
      ? `\nZusatzhinweis: Der gesuchte Lieferant ist "${lieferant.trim()}", bekannte E-Mail-Adressen: ${emails.join(', ')} - nutze diese gezielt in der Gmail-Suche (z.B. als Suchbegriff "from:${emails[0]}"), und werte Treffer ohne erkennbaren Bezug zu diesem Lieferanten als hoechstens "moeglich".`
      : `\nZusatzhinweis: Der gesuchte Lieferant ist "${lieferant.trim()}" - beziehe das stark in Suche und Bewertung ein, werte Treffer ohne erkennbaren Bezug dazu als hoechstens "moeglich".`;
  }

  const messages: any[] = [{ role: 'user', content: `Suchanfrage: ${query}${kundeHinweis}${lieferantHinweis}` }];

  let bewertungen: any[] = [];
  // Nutzer-waehlbare Sicherheitsbremse (Schnell/Normal/Ausfuehrlich in der
  // Erweiterung) - hart begrenzt, damit eine falsche/manipulierte Eingabe
  // keine beliebig teure Endlosschleife an Claude-Aufrufen ausloesen kann.
  const MAX_RUNDEN = Math.min(10, Math.max(1, Number(maxRunden) || 4));
  for (let runde = 0; runde < MAX_RUNDEN; runde++) {
    const antwort = await rufeClaudeMitTools(system, messages, modellName);
    const toolUseBloecke = (antwort.content || []).filter((c: any) => c.type === 'tool_use');
    const abschluss = toolUseBloecke.find((c: any) => c.name === 'ergebnisse_liefern');

    if (abschluss) {
      bewertungen = abschluss.input?.bewertungen || [];
      break;
    }
    if (!toolUseBloecke.length) break; // Claude hat aus irgendeinem Grund keinen Tool-Call gemacht - abbrechen statt haengenzubleiben.

    messages.push({ role: 'assistant', content: antwort.content });
    const toolResults = await Promise.all(toolUseBloecke.map(async (block: any) => ({
      type: 'tool_result',
      tool_use_id: block.id,
      content: await fuehreToolAus(block.name, block.input),
    })));
    messages.push({ role: 'user', content: toolResults });
  }

  // Claudes Bewertung + unsere eigenen, vertrauenswuerdigen Rohdaten zusammenfuehren.
  // Zusaetzliche, vom Claude-Verhalten unabhaengige Absicherung: wurde ein
  // Dokumentart-Vorab-Filter gewaehlt, faellt ein Treffer ohne passende
  // Dokumentart auch dann raus, wenn Claude die Prompt-Anweisung missachtet.
  const ergebnisse = bewertungen
    .map((b: any) => {
      const roh = gesehen.get(`${b.quelle}:${b.id}`);
      if (!roh) return null;
      if (dokumentartenFilterListe && !dokumentartenFilterListe.includes(b.dokumentart)) return null;
      return {
        quelle: roh.quelle,
        id: roh.id,
        titel: roh.titel,
        datum: roh.datum,
        link: roh.link,
        dateityp: roh.dateityp,
        vorschauBild: roh.vorschauBild,
        anhangId: roh.anhangId,
        anhangDateiname: roh.anhangDateiname,
        mailInhalt: roh.mailInhalt,
        absender: roh.absender,
        uebereinstimmung: b.uebereinstimmung === 'hoch' ? 'hoch' : 'moeglich',
        begruendung: b.begruendung || '',
        dokumentart: b.dokumentart || undefined,
      };
    })
    .filter((e: any) => e !== null);

  try {
    await sb.from('dokumentensuche_nutzung_log').insert({
      mitarbeiter_email: mitarbeiterEmail,
      suchbegriff: query,
      quellen: gewuenschteQuellen,
    });
  } catch (e) {
    console.error('Nutzungs-Log fehlgeschlagen:', e);
  }

  return json({ ergebnisse, suchschritte, fehler: fehler.length ? fehler : undefined });
});
