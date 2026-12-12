// ============================================================================
// Dokumenten-Suche - Seitenpanel-Logik.
//
// Ablauf: Google-Login per chrome.identity.launchWebAuthFlow mit Authorization-
// Code + PKCE (kein Client-Secret im Erweiterungscode - der Code-Tausch und
// die spaetere Token-Erneuerung laufen ueber die Edge Function, die das
// Secret serverseitig haelt). Ergebnis ist ein kurzlebiger Access-Token PLUS
// ein langlebiger Refresh-Token, der in chrome.storage.local zwischengespeichert
// wird - laeuft der Access-Token ab, wird er im Hintergrund per Refresh-Token
// automatisch erneuert, ohne dass sich die/der Mitarbeitende erneut mit
// Google verbinden muss (fruehere Version nutzte einen Implicit-Grant-Token
// ohne Erneuerungsmoeglichkeit, der nach ~1h eine erneute manuelle Anmeldung
// erzwang). Die eigentliche Suche laeuft ueber dieselbe Supabase Edge
// Function "dokumenten-suche" (Phase 3: Claude orchestriert die Google-Suche
// selbst und bewertet die Treffer).
//
// PEAX ist bewusst NICHT Teil der gemeinsamen Suche (kein API-Zugang) -
// der PEAX-Chip oeffnet stattdessen direkt PEAX' eigene Suchseite in einem
// neuen Tab. Die genaue URL/Query-Parameter von PEAX' Suchseite sind noch
// nicht bestaetigt (siehe TODO unten) - vorerst wird nur die Suchseite ohne
// vorausgefuellten Begriff geoeffnet.
// ============================================================================

// Ab 0.36.0: OAuth-Client «KI-Agent (MCP)» – die KI-Suche liest Drive/Gmail
// über Googles MCP-Server (Pflicht für KI-Agenten ab 1.2.2027).
const GOOGLE_CLIENT_ID = '689526517764-do0tvh5mg82ptn15ve8v0ad5nl5lnte3.apps.googleusercontent.com';
const GOOGLE_SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/gmail.readonly',
];
// EDGE_FUNCTION_URL, SUPABASE_ANON_KEY, speichereToken, holeGespeichertenToken
// und ladeKuerzel kommen aus google-token.js (auch vom Hintergrund genutzt).

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// Google-Login (Authorization Code + PKCE + Refresh-Token)
// ---------------------------------------------------------------------------
function base64UrlVonBytes(bytes) {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function zufallsCodeVerifier() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64UrlVonBytes(bytes);
}
async function codeChallengeAus(verifier) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64UrlVonBytes(new Uint8Array(hash));
}

function baueAuthUrl(redirectUri, codeChallenge) {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: GOOGLE_SCOPES.join(' '),
    // access_type=offline + prompt=consent erzwingen, dass Google ueberhaupt
    // einen Refresh-Token ausstellt (sonst nur beim allerersten Consent).
    access_type: 'offline',
    prompt: 'consent',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

function parseCodeAusRedirect(redirectUrl) {
  const code = new URL(redirectUrl).searchParams.get('code');
  if (!code) throw new Error('Kein code in der Antwort von Google.');
  return code;
}

function verbinden() {
  $('connectStatus').textContent = 'Google-Anmeldefenster öffnet sich …';
  $('connectStatus').className = 'status-line';
  verbindenAblauf().catch((e) => {
    $('connectStatus').textContent = 'Fehler: ' + e.message;
    $('connectStatus').className = 'status-line err';
  });
}

async function verbindenAblauf() {
  const redirectUri = chrome.identity.getRedirectURL();
  const codeVerifier = zufallsCodeVerifier();
  const codeChallenge = await codeChallengeAus(codeVerifier);
  const redirectUrl = await new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow({ url: baueAuthUrl(redirectUri, codeChallenge), interactive: true }, (url) => {
      if (chrome.runtime.lastError || !url) reject(new Error(chrome.runtime.lastError?.message || 'abgebrochen'));
      else resolve(url);
    });
  });
  const code = parseCodeAusRedirect(redirectUrl);
  const res = await fetch(EDGE_FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ oauthAction: 'exchange', client: GOOGLE_CLIENT_ART, code, codeVerifier, redirectUri }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Fehler ${res.status}`);
  if (!data.accessToken) throw new Error('Kein accessToken erhalten.');
  await speichereToken(data);
  ladeKuerzel().then(zeigeKuerzelStand);
  zeigeSuche();
}

function zeigeSuche() {
  $('connectBox').hidden = true;
  $('searchBox').hidden = false;
  $('kuerzelBox').hidden = false;
  ladeDokumentarten();
  zeigeKuerzelStand();
}

// ---------------------------------------------------------------------------
// Kuerzel (wie Text Blaze): die eigentliche Ersetzung macht kuerzel-content.js
// auf jeder Seite, geladen werden sie im Hintergrund (background.js, alle 15
// Minuten). Hier nur Anzeige "x Kürzel geladen" + Knopf zum sofortigen Laden.
// ---------------------------------------------------------------------------
async function zeigeKuerzelStand() {
  const { kuerzelListe, kuerzelStand } = await chrome.storage.local.get(['kuerzelListe', 'kuerzelStand']);
  const anzahl = (kuerzelListe || []).length;
  const el = $('kuerzelStatus');
  if (kuerzelStand?.fehler) {
    el.textContent = `Kürzel: ${anzahl} vorhanden, letztes Laden fehlgeschlagen (${kuerzelStand.fehler})`;
    el.className = 'status-line err';
  } else {
    el.textContent = anzahl
      ? `Kürzel: ${anzahl} aktiv (${(kuerzelListe || []).map((k) => k.kuerzel).join(', ')})`
      : 'Kürzel: noch keine. Im Nachschlagewerk bei einer Kurzinfo ein Kürzel wie «/mwst» eintragen.';
    el.className = 'status-line';
  }
}

async function kuerzelNeuLaden() {
  $('kuerzelStatus').textContent = 'Kürzel werden geladen …';
  $('kuerzelStatus').className = 'status-line';
  await ladeKuerzel();
  zeigeKuerzelStand();
}

// ---------------------------------------------------------------------------
// Tabs (Alle/Drive/Gmail/PEAX) - ersetzen die fruehere Quelle-Mehrfachauswahl:
// ein Tab bestimmt sowohl welche Filterfelder sichtbar sind als auch welche
// Quellen die Suche durchsucht. Zusaetzlich wird beim Oeffnen des Panels
// versucht, den passenden Tab automatisch anhand der Adresse des gerade
// aktiven Browser-Tabs vorauszuwaehlen (siehe erkenneUndSetzeTabAusAktivemBrowserTab).
// ---------------------------------------------------------------------------
let aktiverTab = 'alle';
let urlZuordnungListe = [];
let standardTabFallback = 'alle';
// Muss vor setzeAktivenTab() deklariert sein, da der allererste Aufruf
// (setzeAktivenTab('alle') weiter unten) schon beim Laden ausgefuehrt wird.
let letzteErgebnisRohliste = [];
let lightboxListe = [];
let lightboxIndex = 0;
// Merkt sich pro Tab (alle/drive/gmail/peax) den letzten Anzeigezustand -
// ein kurzer Blick in einen anderen Tab (ohne dort zu suchen) und zurueck
// soll die eigene Trefferliste nicht wegwerfen (Nutzer-Wunsch 2026-09-27).
let ergebnisseNachTab = {};

// Fest hinterlegte Standardfaelle - admin-gepflegte Zuordnungen (aus der GET-
// Antwort) werden zuerst geprueft, damit sie diese bei Bedarf ueberschreiben
// koennen.
const HARDCODIERTE_URL_ZUORDNUNG = [
  { urlMuster: 'drive.google.com', tab: 'drive' },
  { urlMuster: 'mail.google.com', tab: 'gmail' },
  { urlMuster: 'app.peax.ch', tab: 'peax' },
];

function ermittleTabFuerUrl(url) {
  if (!url) return standardTabFallback;
  const treffer = urlZuordnungListe.find((z) => url.includes(z.urlMuster))
    || HARDCODIERTE_URL_ZUORDNUNG.find((z) => url.includes(z.urlMuster));
  return treffer ? treffer.tab : standardTabFallback;
}

async function erkenneUndSetzeTabAusAktivemBrowserTab() {
  try {
    const tabs = await new Promise((resolve) => chrome.tabs.query({ active: true, currentWindow: true }, resolve));
    setzeAktivenTab(ermittleTabFuerUrl(tabs?.[0]?.url || ''));
  } catch (e) {
    console.error('Aktiven Browser-Tab erkennen fehlgeschlagen:', e);
  }
}

// Momentanen Anzeigezustand (Trefferliste + Statuszeile + "Wonach die KI
// gesucht hat") als einfaches Objekt einfangen/wiederherstellen - so kann ihn
// setzeAktivenTab() pro Tab merken.
function erfasseAnzeigezustand() {
  return {
    liste: letzteErgebnisRohliste,
    docListHTML: $('docList').innerHTML,
    resultsHeaderHidden: $('resultsHeader').hidden,
    resultsCountText: $('resultsCount').textContent,
    statusText: $('statusLine').textContent,
    statusClassName: $('statusLine').className,
    suchschritteHidden: $('suchschritteBox').hidden,
    suchschritteHTML: $('suchschritteListe').innerHTML,
    sortSelectValue: $('sortSelect').value,
  };
}
function wendeAnzeigezustandAn(zustand) {
  letzteErgebnisRohliste = zustand ? zustand.liste : [];
  lightboxListe = letzteErgebnisRohliste;
  $('docList').innerHTML = zustand ? zustand.docListHTML : '';
  $('resultsHeader').hidden = zustand ? zustand.resultsHeaderHidden : true;
  $('resultsCount').textContent = zustand ? zustand.resultsCountText : '';
  $('statusLine').textContent = zustand ? zustand.statusText : '';
  $('statusLine').className = zustand ? zustand.statusClassName : 'status-line';
  $('suchschritteBox').hidden = zustand ? zustand.suchschritteHidden : true;
  $('suchschritteListe').innerHTML = zustand ? zustand.suchschritteHTML : '';
  $('sortSelect').value = zustand ? zustand.sortSelectValue : 'relevanz';
}

function setzeAktivenTab(tab) {
  // Anzeige des BISHERIGEN Tabs merken, bevor gewechselt wird - ein kurzer
  // Blick in einen anderen Tab (ohne dort zu suchen) und zurueck soll die
  // eigene Trefferliste nicht wegwerfen.
  if (aktiverTab) ergebnisseNachTab[aktiverTab] = erfasseAnzeigezustand();

  aktiverTab = tab;
  document.querySelectorAll('.tab-bar button[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('[data-tab-scope]').forEach((el) => {
    el.hidden = !el.dataset.tabScope.split(' ').includes(tab);
  });
  // Ausgeblendete Mehrfachauswahl-Filter (Dokumentart/Dateiformat) auf "Alle"
  // zuruecksetzen - sonst wuerde eine auf einem anderen Tab getroffene, jetzt
  // unsichtbare Auswahl die Suche hier unbemerkt mitfiltern (z.B. Gmail-Tab:
  // Dateiformat ist ausgeblendet, dort reicht "Anhaenge durchsuchen").
  if ($('dokumentartVorabRow').hidden) $('dokumentartVorabRow').querySelector('.chip')?.click();
  if ($('dateiformatRow').hidden) $('dateiformatRow').querySelector('.chip')?.click();

  // Trefferliste dieses Tabs wiederherstellen (falls hier schon mal gesucht
  // wurde), sonst leer anzeigen - nie die eines ANDEREN Tabs.
  wendeAnzeigezustandAn(ergebnisseNachTab[tab]);
}
document.querySelectorAll('.tab-bar button[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setzeAktivenTab(btn.dataset.tab));
});
setzeAktivenTab('alle');

document.querySelectorAll('.seg button[data-genauigkeit]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg button[data-genauigkeit]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

document.querySelectorAll('.seg button[data-runden]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg button[data-runden]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// ---------------------------------------------------------------------------
// Zeitraum-Schnellauswahl: fuellt Von/Bis automatisch aus statt manuell im
// Datumspicker zu klicken.
// ---------------------------------------------------------------------------
function alsDatumInput(d) { return d.toISOString().slice(0, 10); }

function setzeZeitraumSchnellauswahl(aktivesBtn) {
  $('btnZeitraum6Wochen').classList.toggle('active', aktivesBtn === 'sechsWochen');
  $('btnZeitraumJahr').classList.toggle('active', aktivesBtn === 'jahr');
}

$('btnZeitraum6Wochen').addEventListener('click', () => {
  const von = new Date();
  von.setDate(von.getDate() - 42);
  $('zeitraumVon').value = alsDatumInput(von);
  $('zeitraumBis').value = '';
  setzeZeitraumSchnellauswahl('sechsWochen');
});
$('btnZeitraumJahr').addEventListener('click', () => {
  const jahresanfang = new Date(new Date().getFullYear(), 0, 1);
  $('zeitraumVon').value = alsDatumInput(jahresanfang);
  $('zeitraumBis').value = '';
  setzeZeitraumSchnellauswahl('jahr');
});
// Manuelle Datumsaenderung: Schnellauswahl-Buttons zeigen dann keinen
// (falschen) aktiven Zustand mehr an.
$('zeitraumVon').addEventListener('input', () => setzeZeitraumSchnellauswahl(null));
$('zeitraumBis').addEventListener('input', () => setzeZeitraumSchnellauswahl(null));

// Standardmaessig "Letzte 6 Wochen" vorausgewaehlt.
$('btnZeitraum6Wochen').click();

// ---------------------------------------------------------------------------
// Suche
// ---------------------------------------------------------------------------
// An Original-Icons angelehnt (bewusste Ausnahme vom sonst einheitlichen
// Linien-Icon-Stil - Dateityp-Erkennung lebt von den bekannten Farbcodes),
// gleiche SVGs wie im Mockup "Suchpanel".
const FTYPE_ICONS = {
  pdf: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="#fff" stroke="#DADCE0"/><path d="M15 2v5h5z" fill="#F7B4AC"/><rect x="5" y="14" width="14" height="6" rx="1" fill="#DB4437"/><text x="12" y="18.6" font-size="5" font-weight="700" fill="#fff" text-anchor="middle" font-family="Arial, sans-serif">PDF</text></svg>',
  docs: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="#fff" stroke="#DADCE0"/><path d="M15 2v5h5z" fill="#A4C2F4"/><rect x="7" y="9.5" width="10" height="1.8" rx=".5" fill="#4285F4"/><rect x="7" y="13" width="10" height="1.8" rx=".5" fill="#4285F4"/><rect x="7" y="16.5" width="7" height="1.8" rx=".5" fill="#4285F4"/></svg>',
  sheets: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="#fff" stroke="#DADCE0"/><path d="M15 2v5h5z" fill="#A8DAB5"/><rect x="7" y="9.5" width="10" height="7.5" fill="none" stroke="#0F9D58" stroke-width="1.6"/><line x1="7" y1="13.25" x2="17" y2="13.25" stroke="#0F9D58" stroke-width="1.6"/><line x1="12" y1="9.5" x2="12" y2="17" stroke="#0F9D58" stroke-width="1.6"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2" fill="#EA4335"/><path d="M3 6l9 6.5L21 6" fill="none" stroke="#fff" stroke-width="2"/></svg>',
  bild: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" fill="#F3E8FD" stroke="#8C6DAB" stroke-width="1.4"/><circle cx="8.5" cy="9.5" r="2" fill="#8C6DAB"/><path d="M4 17l5-5 4 4 3-3 4 4" fill="none" stroke="#8C6DAB" stroke-width="2"/></svg>',
  generic: '<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" fill="#fff" stroke="#DADCE0"/><path d="M15 2v5h5z" fill="#D7D3CE"/></svg>',
  peax: '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z" fill="#F5C400" stroke="#1E1E1E" stroke-width="1"/></svg>',
};
function ftypeIcon(e) {
  // Gmail-Treffer MIT erkanntem PDF-Anhang zeigen das PDF-Icon statt des
  // generischen Mail-Umschlags - macht auf einen Blick sichtbar, ob eine
  // scharfe Anhang-Vorschau moeglich ist oder nicht (Nutzer-Wunsch 2026-09-27).
  if (e.quelle === 'gmail') return e.anhangId ? FTYPE_ICONS.pdf : FTYPE_ICONS.mail;
  if (e.quelle === 'peax') return FTYPE_ICONS.peax;
  if (e.dateityp === 'application/pdf') return FTYPE_ICONS.pdf;
  if (e.dateityp === 'application/vnd.google-apps.document') return FTYPE_ICONS.docs;
  if (e.dateityp === 'application/vnd.google-apps.spreadsheet') return FTYPE_ICONS.sheets;
  if (e.dateityp?.startsWith('image/')) return FTYPE_ICONS.bild;
  return FTYPE_ICONS.generic;
}
// Ein "Dokument" ist eine eigenstaendige Datei (Drive-Datei oder Gmail-Anhang) -
// ein reiner Treffer im Fliesstext einer Mail ist davon grundsaetzlich etwas
// anderes (kein Dateiname, kein eigenstaendiger Inhalt) und wird deshalb in
// der Liste getrennt angezeigt (Nutzer-Wunsch 2026-09-27).
function istMailtextTreffer(e) {
  return e.quelle === 'gmail' && !e.anhangId;
}
// Bei einem Anhang den Dateinamen zeigen statt des Mail-Betreffs - liest sich
// dann wie ein Dokument statt wie eine Mail.
function anzeigeTitel(e) {
  return e.quelle === 'gmail' && e.anhangId ? (e.anhangDateiname || e.titel) : e.titel;
}
// Absender-Header ist oft "Name (Firma) <adresse@example.com>" - fuer die
// Anzeige reicht der Teil vor der spitzen Klammer (Gmail matcht z.B. auch auf
// den Firmennamen im Absender, nicht nur auf Betreff/Text).
function kurzAbsender(absender) {
  return (absender || '').replace(/\s*<[^>]*>\s*$/, '').trim();
}

const SOURCE_ICONS = {
  drive: '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M8.5 3h7l7.5 13-3.5 6h-15z"/><path fill="#34A853" d="M4.5 22l3.5-6h15l-3.5 6z"/><path fill="#FBBC05" d="M8.5 3l-4 7 4 6.5 4-6.5z"/></svg>',
  gmail: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2" fill="#EA4335"/><path fill="#fff" d="M4 6l8 6 8-6v2l-8 6-8-6z"/></svg>',
  peax: '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z" fill="#F5C400" stroke="#1E1E1E" stroke-width="1"/></svg>',
};
function quelleLabel(quelle) {
  return quelle === 'drive' ? 'Drive' : quelle === 'gmail' ? 'Gmail' : 'PEAX';
}
// PEAX liefert Datum bereits als fertig formatierten Text (z.B. "10.09.2026"),
// Drive/Gmail liefern ein ISO-Datum - deshalb hier je nach Quelle behandeln.
function datumAnzeige(e) {
  return e.quelle === 'peax' ? (e.datum || '') : fmtDatum(e.datum);
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Gmail liefert Anhang-Bytes base64url-codiert (wie bei der Edge Function).
function base64UrlZuBytes(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function fmtDatum(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('de-CH');
}

// PEAX selbst kennt keinen Datumsfilter - die Datumsangabe kommt bereits als
// Schweizer Format "tt.mm.jjjj" aus der Kachel (siehe peax-content.js).
// Fuers Vergleichen mit den Zeitraum-Feldern (ISO-Format vom <input type=date>)
// hier ins gleiche Format umwandeln.
function parsePeaxDatumZuIso(text) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec((text || '').trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

// ---------------------------------------------------------------------------
// Wiederverwendbare Mehrfachauswahl-Chipreihe mit "Alle" (Dokumentart,
// Dateiformat) - leere Auswahl bedeutet "Alle" (keine Einschraenkung).
// ---------------------------------------------------------------------------
function baueMehrfachauswahl(container, optionen) {
  const ausgewaehlt = new Set();
  function render() {
    container.innerHTML = '';
    const alle = document.createElement('span');
    alle.className = 'chip' + (ausgewaehlt.size === 0 ? ' active' : '');
    alle.textContent = 'Alle';
    alle.addEventListener('click', () => { ausgewaehlt.clear(); render(); });
    container.appendChild(alle);
    for (const opt of optionen) {
      const chip = document.createElement('span');
      chip.className = 'chip' + (opt.icon ? ' ftype-chip' : '') + (ausgewaehlt.has(opt.value) ? ' active' : '');
      chip.title = opt.label;
      if (opt.icon) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'chip-icon';
        iconSpan.innerHTML = opt.icon;
        chip.appendChild(iconSpan);
      } else {
        chip.appendChild(document.createTextNode(opt.label));
      }
      chip.addEventListener('click', () => {
        if (ausgewaehlt.has(opt.value)) ausgewaehlt.delete(opt.value); else ausgewaehlt.add(opt.value);
        render();
      });
      container.appendChild(chip);
    }
  }
  render();
  return { getSelected: () => (ausgewaehlt.size ? [...ausgewaehlt] : undefined) };
}

const dateiformatAuswahl = baueMehrfachauswahl($('dateiformatRow'), [
  { value: 'pdf', label: 'PDF', icon: FTYPE_ICONS.pdf },
  { value: 'docs', label: 'Google Docs', icon: FTYPE_ICONS.docs },
  { value: 'sheets', label: 'Google Sheets', icon: FTYPE_ICONS.sheets },
  { value: 'mail', label: 'Mail', icon: FTYPE_ICONS.mail },
  { value: 'bild', label: 'Bild', icon: FTYPE_ICONS.bild },
]);

let dokumentartAuswahl = { getSelected: () => undefined };
async function ladeDokumentarten() {
  try {
    const res = await fetch(EDGE_FUNCTION_URL, {
      method: 'GET',
      headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    });
    const data = await res.json();
    const optionen = (data.dokumentarten || []).map((name) => ({ value: name, label: name }));
    dokumentartAuswahl = baueMehrfachauswahl($('dokumentartVorabRow'), optionen);
    $('lieferantenListe').innerHTML = (data.lieferanten || [])
      .map((name) => `<option value="${esc(name)}"></option>`)
      .join('');
    urlZuordnungListe = data.urlZuordnung || [];
    standardTabFallback = data.standardTabFallback || 'alle';
  } catch (e) {
    console.error('Dokumentarten laden fehlgeschlagen:', e);
  } finally {
    // Erst NACH dem Laden der (admin-gepflegten) URL-Zuordnung erkennen, sonst
    // wuerde beim allerersten Panel-Oeffnen noch mit leerer Liste (nur den
    // hartcodierten Standardfaellen) erkannt.
    erkenneUndSetzeTabAusAktivemBrowserTab();
  }
}

function zeichneErgebnisseZeile(e, i) {
  const row = document.createElement('div');
  row.className = 'doc-row';
  row.innerHTML = `
    <span class="doc-icon">${ftypeIcon(e)}</span>
    <span class="doc-main">
      <div class="doc-top-line">
        <div class="doc-title"></div>
        <span class="match-badge"></span>
      </div>
      <div class="doc-meta"></div>
      <div class="doc-begruendung"></div>
    </span>
    ${e.vorschauBild ? `<img class="hover-vorschau" src="${e.vorschauBild}" loading="lazy">` : ''}`;
  const hoverBild = row.querySelector('.hover-vorschau');
  if (hoverBild) hoverBild.onerror = () => hoverBild.remove();
  row.querySelector('.doc-title').textContent = anzeigeTitel(e);
  const badge = row.querySelector('.match-badge');
  if (e.uebereinstimmung) {
    badge.textContent = e.uebereinstimmung === 'hoch' ? 'Hoch' : 'Möglich';
    badge.classList.add(e.uebereinstimmung === 'hoch' ? 'hoch' : 'moeglich');
  } else {
    badge.hidden = true;
  }
  const metaTeile = [`<span class="src-icon">${SOURCE_ICONS[e.quelle] || ''}</span>${quelleLabel(e.quelle)}`, datumAnzeige(e)];
  if (e.dokumentart) metaTeile.push(e.dokumentart);
  // Bei einem Anhang zusaetzlich den Mail-Betreff zeigen, aus dem er stammt -
  // sonst wirkt der jetzt als Titel angezeigte Dateiname kontextlos.
  if (e.quelle === 'gmail' && e.anhangId) metaTeile.push(`aus Mail «${esc(e.titel)}»`);
  if (e.quelle === 'gmail' && kurzAbsender(e.absender)) metaTeile.push(`von ${esc(kurzAbsender(e.absender))}`);
  row.querySelector('.doc-meta').innerHTML = metaTeile.filter(Boolean).join(' · ');
  row.querySelector('.doc-begruendung').textContent = e.begruendung || '';
  row.addEventListener('click', () => openLightbox(i));
  return row;
}

// Dokumente (Drive-Dateien + Gmail-Anhaenge) und reine Mailtext-Treffer sind
// grundsaetzlich unterschiedliche Dinge (echte Datei vs. nur Fliesstext) -
// deshalb getrennt gruppiert statt vermischt (Nutzer-Wunsch 2026-09-27).
function zeichneErgebnisse(ergebnisse) {
  lightboxListe = ergebnisse;
  $('resultsHeader').hidden = false;
  $('resultsCount').textContent = `${ergebnisse.length} Dokument${ergebnisse.length === 1 ? '' : 'e'}`;
  $('docList').innerHTML = '';

  const dokumente = [];
  const mailtreffer = [];
  ergebnisse.forEach((e, i) => (istMailtextTreffer(e) ? mailtreffer : dokumente).push(i));

  const beideGruppen = dokumente.length > 0 && mailtreffer.length > 0;
  function zeichneGruppe(titel, indizes) {
    if (!indizes.length) return;
    if (beideGruppen) {
      const header = document.createElement('div');
      header.className = 'doc-gruppen-titel';
      header.textContent = titel;
      $('docList').appendChild(header);
    }
    indizes.forEach((i) => $('docList').appendChild(zeichneErgebnisseZeile(ergebnisse[i], i)));
  }
  zeichneGruppe('Dokumente', dokumente);
  zeichneGruppe('Treffer im Mailtext', mailtreffer);
}

// ---------------------------------------------------------------------------
// Sortierung (Relevanz = Original-Reihenfolge der KI, sonst Datum/Dateityp).
// ---------------------------------------------------------------------------
function sortiereUndZeichne() {
  const modus = $('sortSelect').value;
  let liste = [...letzteErgebnisRohliste];
  if (modus === 'datum-neu') liste.sort((a, b) => new Date(b.datum || 0) - new Date(a.datum || 0));
  else if (modus === 'datum-alt') liste.sort((a, b) => new Date(a.datum || 0) - new Date(b.datum || 0));
  else if (modus === 'dateityp') liste.sort((a, b) => (a.dateityp || a.quelle).localeCompare(b.dateityp || b.quelle));
  zeichneErgebnisse(liste);
}
$('sortSelect').addEventListener('change', sortiereUndZeichne);

// ---------------------------------------------------------------------------
// Vorschau-Lightbox: klicken zeigt Details + Vor/Zurueck statt sofort einen
// neuen Tab zu oeffnen (Muster aus dem Mockup "Suchpanel").
// ---------------------------------------------------------------------------
function openLightbox(i) {
  lightboxIndex = i;
  renderLightbox();
  $('lightbox').classList.add('open');
}
function closeLightbox() { $('lightbox').classList.remove('open'); }
function navLightbox(delta) {
  lightboxIndex = (lightboxIndex + delta + lightboxListe.length) % lightboxListe.length;
  renderLightbox();
}
let letzterGmailBlobUrl = null;
// Zu welchem Mail-Treffer der aktuell gecachte Blob gehoert - beim Wechsel
// zwischen "Anhang"/"Mailtext"-Reiter fuer DIESELBE Mail (siehe
// zeigeGmailAnhang) muss der PDF-Anhang nicht jedes Mal neu geladen werden.
let letzterGmailBlobUrlId = null;
// Zaehler, um veraltete Antworten zu verwerfen, wenn man schnell zum
// naechsten Treffer weiterklickt, bevor der Anhang fertig geladen ist.
let gmailAnhangLadeZaehler = 0;
async function ladeGmailAnhangVorschau(eintrag) {
  const meineNummer = ++gmailAnhangLadeZaehler;
  const wrap = $('lbVorschauWrap');
  const bild = $('lbVorschauBild');
  const iframe = $('lbVorschauIframe');
  try {
    const token = await holeGespeichertenToken();
    if (!token || meineNummer !== gmailAnhangLadeZaehler) return;
    const res = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${eintrag.id}/attachments/${eintrag.anhangId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok || meineNummer !== gmailAnhangLadeZaehler) return;
    const daten = await res.json();
    const bytes = base64UrlZuBytes(daten.data);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    if (meineNummer !== gmailAnhangLadeZaehler) {
      // Nutzer hat inzwischen zu einem anderen Treffer weitergeklickt.
      URL.revokeObjectURL(url);
      return;
    }
    letzterGmailBlobUrl = url;
    letzterGmailBlobUrlId = eintrag.id;
    wrap.hidden = false;
    wrap.classList.add('kein-ziehen');
    bild.hidden = true;
    iframe.hidden = false;
    iframe.src = url;
  } catch (err) {
    console.error('Gmail-Anhang laden fehlgeschlagen:', err);
  }
}

// Zeigt fuer einen Gmail-Treffer den PDF-Anhang bzw. den Mailtext an - beide
// koennen bei derselben Mail vorhanden sein, der Reiter "lbAnsichtTabs"
// (siehe renderLightbox) wechselt dann zwischen den beiden Ansichten,
// statt eins von beidem zu verstecken (Nutzer-Wunsch 2026-09-27).
function zeigeGmailAnhang(e) {
  const wrap = $('lbVorschauWrap');
  const bild = $('lbVorschauBild');
  const iframe = $('lbVorschauIframe');
  const mailInhaltBox = $('lbMailInhalt');
  wrap.hidden = false;
  wrap.classList.add('kein-ziehen');
  bild.hidden = true;
  mailInhaltBox.hidden = true;
  if (letzterGmailBlobUrl && letzterGmailBlobUrlId === e.id) {
    iframe.hidden = false;
    iframe.src = letzterGmailBlobUrl;
  } else {
    ladeGmailAnhangVorschau(e);
  }
}
function zeigeGmailMailtext(e) {
  const wrap = $('lbVorschauWrap');
  const bild = $('lbVorschauBild');
  const iframe = $('lbVorschauIframe');
  const mailInhaltBox = $('lbMailInhalt');
  wrap.hidden = false;
  wrap.classList.add('kein-ziehen');
  bild.hidden = true;
  iframe.hidden = true;
  mailInhaltBox.hidden = false;
  mailInhaltBox.textContent = e.mailInhalt || '';
}
document.querySelectorAll('#lbAnsichtTabs button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#lbAnsichtTabs button').forEach((b) => b.classList.toggle('active', b === btn));
    const e = lightboxListe[lightboxIndex];
    if (!e) return;
    if (btn.dataset.ansicht === 'anhang') zeigeGmailAnhang(e);
    else zeigeGmailMailtext(e);
  });
});

function renderLightbox() {
  const e = lightboxListe[lightboxIndex];
  if (!e) return;
  $('lbIcon').innerHTML = ftypeIcon(e);
  $('lbTitle').textContent = anzeigeTitel(e);
  const lbMetaTeile = [`<span class="src-icon">${SOURCE_ICONS[e.quelle] || ''}</span>${quelleLabel(e.quelle)}`, datumAnzeige(e)];
  if (e.dokumentart) lbMetaTeile.push(e.dokumentart);
  if (e.quelle === 'gmail' && e.anhangId) lbMetaTeile.push(`aus Mail «${esc(e.titel)}»`);
  if (e.quelle === 'gmail' && kurzAbsender(e.absender)) lbMetaTeile.push(`von ${esc(kurzAbsender(e.absender))}`);
  $('lbMeta').innerHTML = lbMetaTeile.filter(Boolean).join(' · ');
  const badge = $('lbMatch');
  if (e.uebereinstimmung) {
    badge.hidden = false;
    badge.textContent = e.uebereinstimmung === 'hoch' ? 'Hohe Übereinstimmung' : 'Mögliche Übereinstimmung';
    badge.className = 'match-badge ' + (e.uebereinstimmung === 'hoch' ? 'hoch' : 'moeglich');
  } else {
    badge.hidden = true;
  }
  $('lbBody').textContent = e.begruendung || '';
  $('lbPosition').textContent = `${lightboxIndex + 1} von ${lightboxListe.length}`;
  $('lbOpen').onclick = () => chrome.tabs.create({ url: e.link, active: true });

  const wrap = $('lbVorschauWrap');
  const bild = $('lbVorschauBild');
  const iframe = $('lbVorschauIframe');
  const seitenBox = $('lbVorschauSeiten');
  const schaerferBtn = $('lbPeaxSchaerfer');
  const mailInhaltBox = $('lbMailInhalt');
  const ansichtTabs = $('lbAnsichtTabs');
  seitenBox.hidden = true;
  seitenBox.innerHTML = '';
  schaerferBtn.hidden = true;
  schaerferBtn.disabled = false;
  schaerferBtn.textContent = 'Scharfe Vorschau laden';
  mailInhaltBox.hidden = true;
  mailInhaltBox.textContent = '';
  ansichtTabs.hidden = true;
  ansichtTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.ansicht === 'anhang'));

  // Blob-URL eines evtl. vorher angezeigten Gmail-Anhangs freigeben, bevor
  // wir zu einem anderen Treffer wechseln (sonst haeuft sich der Speicher).
  if (letzterGmailBlobUrl) {
    URL.revokeObjectURL(letzterGmailBlobUrl);
    letzterGmailBlobUrl = null;
    letzterGmailBlobUrlId = null;
  }

  if (e.quelle === 'drive') {
    // Drive bietet eine offizielle Einbett-Vorschau, die mehrseitige PDFs/Docs
    // per echtem Scrollen anzeigt (statt nur eines statischen Vorschaubilds
    // der ersten Seite) - kein zusaetzlicher API-Aufruf noetig.
    wrap.hidden = false;
    wrap.classList.add('kein-ziehen');
    bild.hidden = true;
    bild.removeAttribute('src');
    iframe.hidden = false;
    iframe.src = `https://drive.google.com/file/d/${e.id}/preview`;
  } else {
    iframe.hidden = true;
    iframe.removeAttribute('src');
    wrap.classList.remove('kein-ziehen');
    bild.hidden = false;
    if (e.vorschauBild) {
      wrap.hidden = false;
      bild.src = e.vorschauBild;
      bild.onerror = () => { wrap.hidden = true; };
    } else {
      wrap.hidden = true;
      bild.removeAttribute('src');
    }
    // PEAX hat keine Einbett-Vorschau wie Drive - stattdessen auf Wunsch
    // (kann einige Sekunden dauern, oeffnet kurz einen Hintergrund-Tab)
    // die echten, scharfen Seiten aus PEAX' eigenem PDF-Betrachter holen.
    if (e.quelle === 'peax') {
      wrap.hidden = false;
      schaerferBtn.hidden = false;
    }
    // Gmail hat (anders als PEAX) eine offizielle Anhang-API - die PDF-Bytes
    // koennen direkt geholt und wie bei Drive als eingebettetes PDF (mit
    // echtem Scrollen) gezeigt werden, kein Screenshot-Umweg noetig.
    if (e.quelle === 'gmail' && e.anhangId && e.mailInhalt) {
      // Beides vorhanden (Anhang UND relevanter Mailtext) - Umschalter
      // zeigen, standardmaessig mit dem Anhang startend.
      ansichtTabs.hidden = false;
      zeigeGmailAnhang(e);
    } else if (e.quelle === 'gmail' && e.anhangId) {
      zeigeGmailAnhang(e);
    } else if (e.quelle === 'gmail' && e.mailInhalt) {
      // Kein PDF-Anhang gefunden - stattdessen den vollen Mailtext direkt
      // hier anzeigen (statt nur der kurzen KI-Begruendung), ohne ein
      // separates Fenster/Tab zu oeffnen.
      zeigeGmailMailtext(e);
    }
  }
}

// PEAX hat keine per DevTools auffindbare PDF-Datei-Adresse (geprueft
// 2026-09-27) - deshalb wird kurz ein Hintergrund-Tab mit dem echten
// Dokument geoeffnet, PEAX' eigener PDF-Betrachter rendert die Seiten, das
// Content-Script (peax-content.js) liest sie als fertige Bilder aus
// (canvas.toDataURL) und schickt sie zurueck. Kein API-Zugriff noetig, da
// nur gelesen wird, was PEAX selbst schon auf dem Bildschirm zeichnet.
let peaxSchaerfereLadeLaeuft = false;
async function ladeSchaerferePeaxVorschau(eintrag) {
  if (peaxSchaerfereLadeLaeuft) return; // Doppelklick o.ae. ignorieren, sonst laufen zwei Ladevorgaenge parallel
  peaxSchaerfereLadeLaeuft = true;

  const btn = $('lbPeaxSchaerfer');
  const seitenBox = $('lbVorschauSeiten');
  const bild = $('lbVorschauBild');
  btn.disabled = true;
  btn.textContent = 'Lade … (kann einige Sekunden dauern)';

  let fenster;
  let tab;
  let vorherigesFensterId;
  try {
    // Wichtige Funde (2026-09-27): Ein Hintergrund-Tab (active:false) bleibt
    // fuer den Browser "unsichtbar" (document.hidden=true), PEAX' PDF-
    // Betrachter zeichnet dann nie etwas in den Canvas. Ein Fenster komplett
    // ausserhalb des Bildschirms lehnt Chrome ab ("Bounds must be at least
    // 50% within visible screen space"). Und selbst ein normal positioniertes
    // Fenster mit focused:false reicht NICHT - offenbar zaehlt fuer die
    // Sichtbarkeit auch, ob das FENSTER selbst im Vordergrund ist, nicht nur
    // ob der Tab darin aktiv ist. Ein echter, kurzer Fokus-Wechsel laesst
    // sich technisch also nicht vermeiden - wir merken uns aber das vorher
    // aktive Fenster, um den Fokus danach automatisch zurueckzugeben (der
    // eigentliche Tab-Inhalt des Nutzers bleibt dabei unberuehrt, nur ein
    // separates Fenster blitzt kurz zusaetzlich auf).
    vorherigesFensterId = await new Promise((resolve) => {
      chrome.windows.getLastFocused((w) => resolve(w?.id));
    });
    fenster = await new Promise((resolve, reject) => {
      chrome.windows.create(
        { url: eintrag.link, type: 'popup', focused: true, width: 900, height: 700 },
        (w) => {
          if (chrome.runtime.lastError || !w) reject(new Error(chrome.runtime.lastError?.message || 'Fenster konnte nicht geöffnet werden.'));
          else resolve(w);
        }
      );
    });
    // windows.create liefert "tabs" nicht immer zuverlaessig direkt mit -
    // zur Sicherheit den Tab notfalls per eigener Abfrage nachholen.
    tab = fenster.tabs?.[0];
    if (!tab) {
      tab = await new Promise((resolve) => {
        chrome.tabs.query({ windowId: fenster.id }, (tabs) => resolve(tabs?.[0]));
      });
    }
    if (!tab) throw new Error('Kein Tab im neuen Fenster gefunden.');
    await new Promise((resolve) => {
      function listener(tabId, info) {
        if (tabId === tab.id && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      }
      chrome.tabs.onUpdated.addListener(listener);
    });
    const antwort = await new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tab.id, { peaxAction: 'seiten-lesen' }, (res) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(res);
      });
    });
    const seiten = antwort?.seiten || [];
    if (!seiten.length) {
      const d = antwort?.diagnose;
      const diagnoseText = d
        ? ` (Container: ${d.containerGefunden ? 'ja' : 'nein'}, Seiten: ${d.seitenGefunden}, Canvas: ${d.canvasGefunden}, Canvas-Fehler: ${d.canvasFehler})`
        : '';
      btn.textContent = `Konnte keine Seiten lesen – bitte "Original öffnen" nutzen.${diagnoseText}`;
      return;
    }
    seitenBox.innerHTML = seiten.map((src) => `<img src="${src}">`).join('');
    seitenBox.hidden = false;
    bild.hidden = true;
    btn.hidden = true;
  } catch (err) {
    btn.textContent = `Fehler beim Laden – bitte "Original öffnen" nutzen. (${err.message || err})`;
  } finally {
    btn.disabled = false;
    peaxSchaerfereLadeLaeuft = false;
    if (fenster) chrome.windows.remove(fenster.id).catch(() => {});
    if (vorherigesFensterId) chrome.windows.update(vorherigesFensterId, { focused: true }).catch(() => {});
  }
}
$('lbPeaxSchaerfer').addEventListener('click', () => {
  const e = lightboxListe[lightboxIndex];
  if (e) ladeSchaerferePeaxVorschau(e);
});
$('lbClose').addEventListener('click', closeLightbox);
$('lbPrev').addEventListener('click', () => navLightbox(-1));
$('lbNext').addEventListener('click', () => navLightbox(1));
$('lightbox').addEventListener('click', (ev) => { if (ev.target === $('lightbox')) closeLightbox(); });

// ---------------------------------------------------------------------------
// Vorschaubild per Maus verschieben (Bild ist groesser als der sichtbare
// Rahmen gerendert - Ziehen zeigt den Rest, ohne das Fenster selbst zu
// vergroessern).
// ---------------------------------------------------------------------------
(function () {
  const wrap = $('lbVorschauWrap');
  const bild = $('lbVorschauBild');
  let ziehtGerade = false;
  let startX = 0, startY = 0, curX = 0, curY = 0, minX = 0, minY = 0;

  bild.addEventListener('load', () => {
    curX = 0; curY = 0;
    bild.style.transform = 'translate(0px, 0px)';
    minX = Math.min(0, wrap.clientWidth - bild.offsetWidth);
    minY = Math.min(0, wrap.clientHeight - bild.offsetHeight);
  });

  wrap.addEventListener('mousedown', (ev) => {
    if (wrap.classList.contains('kein-ziehen')) return; // Drive-Einbettung scrollt selbst
    ziehtGerade = true;
    startX = ev.clientX - curX;
    startY = ev.clientY - curY;
    wrap.classList.add('greift');
  });
  window.addEventListener('mousemove', (ev) => {
    if (!ziehtGerade) return;
    curX = Math.min(0, Math.max(minX, ev.clientX - startX));
    curY = Math.min(0, Math.max(minY, ev.clientY - startY));
    bild.style.transform = `translate(${curX}px, ${curY}px)`;
  });
  window.addEventListener('mouseup', () => { ziehtGerade = false; wrap.classList.remove('greift'); });
})();

// PEAX-Suche: kein API-Zugang (offizielle Anbindung mit CHF 7'500.- offeriert,
// abgelehnt) - stattdessen wird PEAX' eigene Suchseite im Hintergrund
// geoeffnet, das Content-Script (peax-content.js) tippt den Suchbegriff in
// PEAX' eigenes Suchfeld und loest per Enter die Suche aus (bestaetigt: ein
// URL-Parameter funktioniert NICHT, PEAX' Suche laeuft rein clientseitig
// ohne Adressaenderung), danach wird die Ergebnisliste ausgelesen. Keine
// KI-Bewertung, PEAX' eigene Trefferliste wird 1:1 uebernommen.
async function suchePeax(query) {
  $('searchBtn').disabled = true;
  $('statusLine').textContent = 'Lese Ergebnisse direkt aus PEAX …';
  $('statusLine').className = 'status-line';
  $('resultsHeader').hidden = true;
  $('docList').innerHTML = '';
  $('suchschritteBox').hidden = true;

  let tab;
  try {
    tab = await new Promise((resolve, reject) => {
      chrome.tabs.create({ url: 'https://app.peax.ch/inbox/search', active: false }, (t) => {
        if (chrome.runtime.lastError || !t) reject(new Error(chrome.runtime.lastError?.message || 'Tab konnte nicht geöffnet werden.'));
        else resolve(t);
      });
    });
    await new Promise((resolve) => {
      function listener(tabId, info) {
        if (tabId === tab.id && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      }
      chrome.tabs.onUpdated.addListener(listener);
    });
    const antwort = await new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tab.id, { peaxAction: 'suche', begriff: query }, (res) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(res);
      });
    });

    letzteErgebnisRohliste = antwort?.ergebnisse || [];

    // PEAX selbst kann nicht nach Zeitraum filtern - deshalb erst hier,
    // nachtraeglich auf der bereits ausgelesenen Trefferliste.
    const zeitraumVon = $('zeitraumVon').value;
    const zeitraumBis = $('zeitraumBis').value;
    if (zeitraumVon || zeitraumBis) {
      letzteErgebnisRohliste = letzteErgebnisRohliste.filter((e) => {
        const iso = parsePeaxDatumZuIso(e.datum);
        if (!iso) return true; // kein erkennbares Datum - lieber anzeigen als verstecken
        if (zeitraumVon && iso < zeitraumVon) return false;
        if (zeitraumBis && iso > zeitraumBis) return false;
        return true;
      });
    }

    $('sortSelect').value = 'relevanz';
    zeichneErgebnisse(letzteErgebnisRohliste);
    if (antwort && !antwort.sucheAusgeloest) {
      $('statusLine').textContent = 'PEAX-Suchfeld nicht gefunden (Seitenstruktur hat sich vermutlich geändert) - zeigt evtl. ungefilterte Ergebnisse. Bitte melden.';
      $('statusLine').className = 'status-line err';
    } else {
      $('statusLine').textContent = letzteErgebnisRohliste.length
        ? ''
        : 'Keine Treffer gefunden.';
    }
  } catch (e) {
    $('statusLine').textContent = 'Fehler bei der PEAX-Suche: ' + e.message;
    $('statusLine').className = 'status-line err';
  } finally {
    $('searchBtn').disabled = false;
    if (tab) chrome.tabs.remove(tab.id).catch(() => {});
  }
}

async function suchen() {
  if (aktiverTab === 'peax') {
    // Zwei getrennte Felder (Lieferant/Details) statt einem einzelnen
    // Suchfeld - PEAX selbst kennt zwar keine getrennten Suchparameter
    // (nimmt nur einen einzigen Begriff entgegen), aber die Aufteilung hilft
    // Mitarbeitenden daran zu denken, ueberhaupt mehrere Angaben zu machen
    // (Nutzer-Wunsch 2026-09-27).
    const lieferant = $('peaxLieferantFeld').value.trim();
    const details = $('peaxDetailsFeld').value.trim();
    const query = [lieferant, details].filter(Boolean).join(' ');
    if (!query) return;
    await suchePeax(query);
    return;
  }

  const query = $('queryInput').value.trim();
  if (!query) return;

  const token = await holeGespeichertenToken();
  if (!token) {
    $('connectBox').hidden = false;
    $('searchBox').hidden = true;
    $('connectStatus').textContent = 'Anmeldung ist abgelaufen, bitte erneut verbinden.';
    $('connectStatus').className = 'status-line err';
    return;
  }

  const quellen = aktiverTab === 'drive' ? ['drive'] : aktiverTab === 'gmail' ? ['gmail'] : ['drive', 'gmail'];
  const quellenText = quellen.length === 2 ? 'Drive/Gmail' : quellen[0] === 'drive' ? 'Drive' : 'Gmail';

  $('searchBtn').disabled = true;
  $('statusLine').textContent = `KI durchsucht ${quellenText}, kann ein paar Sekunden dauern …`;
  $('statusLine').className = 'status-line';
  $('resultsHeader').hidden = true;
  $('docList').innerHTML = '';
  $('suchschritteBox').hidden = true;

  try {
    const profil = await new Promise((resolve) => chrome.identity.getProfileUserInfo({ accountStatus: 'ANY' }, resolve));
    const res = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({
        query,
        client: GOOGLE_CLIENT_ART,
        mitarbeiterEmail: profil?.email || 'unbekannt',
        googleAccessToken: token,
        quellen,
        zeitraumVon: $('zeitraumVon').value || undefined,
        zeitraumBis: $('zeitraumBis').value || undefined,
        kunde: $('kundeFeld').value.trim() || undefined,
        lieferant: $('lieferantFeld').value.trim() || undefined,
        dokumentarten: dokumentartAuswahl.getSelected(),
        dateiformate: dateiformatAuswahl.getSelected(),
        papierkorbSpam: $('papierkorbSpam').checked,
        suchgenauigkeit: document.querySelector('.seg button[data-genauigkeit].active')?.dataset.genauigkeit || 'sinngemaess',
        maxRunden: Number(document.querySelector('.seg button[data-runden].active')?.dataset.runden || '7'),
        modell: document.querySelector('.seg button[data-modell].active')?.dataset.modell || 'sonnet',
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Fehler ${res.status}`);

    letzteErgebnisRohliste = data.ergebnisse || [];
    $('sortSelect').value = 'relevanz';
    zeichneErgebnisse(letzteErgebnisRohliste);

    const schritte = data.suchschritte || [];
    if (schritte.length) {
      $('suchschritteBox').hidden = false;
      $('suchschritteListe').innerHTML = schritte
        .map((s) => `<li>${s.quelle === 'drive' ? 'Drive' : 'Gmail'}: „${esc(s.begriff)}“</li>`)
        .join('');
    }

    if (data.fehler?.length) {
      $('statusLine').textContent = 'Teilweise fehlgeschlagen: ' + data.fehler.join(' / ');
      $('statusLine').className = 'status-line err';
    } else {
      $('statusLine').textContent = '';
    }
  } catch (e) {
    $('statusLine').textContent = 'Fehler: ' + e.message;
    $('statusLine').className = 'status-line err';
  } finally {
    $('searchBtn').disabled = false;
  }
}

$('connectBtn').addEventListener('click', verbinden);
$('searchBtn').addEventListener('click', suchen);
$('kuerzelNeuBtn').addEventListener('click', kuerzelNeuLaden);
$('queryInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') suchen(); });
$('peaxLieferantFeld').addEventListener('keydown', (e) => { if (e.key === 'Enter') suchen(); });
$('peaxDetailsFeld').addEventListener('keydown', (e) => { if (e.key === 'Enter') suchen(); });

// ---------------------------------------------------------------------------
// Start: pruefen, ob schon ein gueltiges Google-Token vorliegt.
// ---------------------------------------------------------------------------
(async () => {
  const token = await holeGespeichertenToken();
  if (token) return zeigeSuche();
  // Update auf 0.36.0: alter Google-Zugang gilt nicht mehr
  const { googleToken } = await chrome.storage.local.get('googleToken');
  if (googleToken && googleToken.client !== GOOGLE_CLIENT_ART) {
    $('connectStatus').textContent = 'Neue Version: Bitte einmal neu mit Google verbinden.';
    $('connectStatus').className = 'status-line';
  }
})();
