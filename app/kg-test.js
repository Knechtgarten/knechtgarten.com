/* kg-test.js – Testumgebung Zeiterfassung (2026-12-16). Wird von kg-stil.js geladen, solange dieser Browser-Tab im Testmodus ist (sessionStorage 'kg-test').
   Leitet alle Zugriffe auf Zeit-/Absenz-Tabellen auf den Testbereich um (public.test_* → Schema «test», Migration 20261216180000), alles andere ist nur lesbar.
   Datum («heute») und Person («Ansicht als») gehen als Kopfzeilen x-test-heute / x-test-person mit; new Date() liefert das Testdatum (Date.now() bleibt echt, sonst spinnt die Anmeldung). */
(function(){
  const KEY = 'kg-test', BASIS = 'https://oalapdxinqlnzwxhyuzy.supabase.co', TX = 'In der Testumgebung gesperrt – die echten Daten bleiben unberührt.';
  let Z0 = null; try { Z0 = JSON.parse(sessionStorage.getItem(KEY)); } catch(e){} if(!Z0 || window.KGTest) return;
  const ST = Object.assign({ heute: '2027-02-03', person: null }, Z0);
  const TAB = new Set(['benutzer','planer_absenz_typ','planer_feiertag','app_einstellung','planer_einsatz','planer_datei','planer_sperre','zeit_anstellung','zeit_tag','zeit_korrektur','zeit_abschluss','zeit_monat','zeit_visum','zeit_freigabe','zeit_austritt']);
  const RPC = new Set(['zeit_visieren','zeit_freigeben','zeit_spaeter','zeit_einwand','zeit_freigabe_erledigt','zeit_monat_oeffnen','zeit_bestaetigen','zeit_austritt_bestaetigen','planer_ein_austritt','meine_gruppen_mitglieder']);
  const RPC_LESEN = new Set(['pflege_zustaendige','qr_bestellung_punkt']), STILL = new Set(['tool_aufruf']);   // STILL: ohne Meldung weglassen
  const SEITEN = /\/(zeit-live-v1|zeit-personal-live-v1|zeit-test-live-v1|zeit-einstellungen-live-v1|einsatzplaner-live-v1|tool-d-kunden-live-v1)\.html/;

  // ---- Datum ----
  const ED = window.Date, j = new ED(), [jy, jm, jd] = ST.heute.split('-').map(Number), off = +new ED(jy, jm - 1, jd, j.getHours(), j.getMinutes(), j.getSeconds(), j.getMilliseconds()) - +j;
  window.Date = new Proxy(ED, { construct: (T, a, nt) => a.length ? Reflect.construct(T, a, nt === window.Date ? T : nt) : new T(T.now() + off), apply: T => new T(T.now() + off).toString() });

  // ---- Zugriffe umleiten ----
  const ok = d => new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
  const nein = () => new Response(JSON.stringify({ message: TX, error: TX, code: 'TEST' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  const ef = window.fetch.bind(window);
  window.fetch = async (ein, init) => {
    const url0 = typeof ein === 'string' ? ein : ein instanceof URL ? ein.href : ein.url; if(!url0 || !url0.startsWith(BASIS)) return ef(ein, init);
    const u = new URL(url0), m = String((init && init.method) || (ein && ein.method) || 'GET').toUpperCase(), lesen = m === 'GET' || m === 'HEAD', p = u.pathname;
    if(p.startsWith('/auth/')) return ef(ein, init);
    if(p.startsWith('/storage/')) return lesen || /\/object\/(sign|list)\//.test(p) ? ef(ein, init) : nein();
    if(p.startsWith('/functions/')) return nein();
    if(!p.startsWith('/rest/v1/')) return lesen ? ef(ein, init) : nein();
    const teil = p.slice(9), h = new Headers((init && init.headers) || (ein instanceof Request ? ein.headers : undefined));
    h.set('x-test-heute', ST.heute); if(ST.person) h.set('x-test-person', ST.person);
    if(teil.startsWith('rpc/')){ const f = teil.slice(4);
      if(RPC.has(f)) u.pathname = '/rest/v1/rpc/test_' + f; else if(STILL.has(f)) return ok(null); else if(!RPC_LESEN.has(f) && !f.startsWith('test_')) return nein(); }
    else if(TAB.has(teil)){ u.pathname = '/rest/v1/test_' + teil; const s = u.searchParams.get('select'); if(s && /planer_datei\(/.test(s)) u.searchParams.set('select', s.replace(/planer_datei\(/g, 'planer_datei:test_planer_datei(')); }
    else if(!lesen && !teil.startsWith('test_')) return teil === 'tool_menue' ? ok([]) : nein();
    return ef(u.href, { ...(init || {}), method: m, headers: h, body: init && init.body != null ? init.body : ein instanceof Request && !lesen ? await ein.clone().text() : undefined });
  };
  const xo = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(m, url, ...r){ if(String(url).startsWith(BASIS) && !/^(get|head)$/i.test(m)) throw new Error(TX); return xo.call(this, m, url, ...r); };

  // ---- Person: Anmeldung zeigt die gewählte Person (die echte Anmeldung bleibt) ----
  const alsPerson = s => s && ST.person ? { ...s, user: { ...s.user, id: ST.person } } : s;
  const huelle = lib => { if(!lib || !lib.createClient || lib._kgTest) return lib; const cc = lib.createClient;
    const neu = (...a) => { const c = cc(...a), gs = c.auth.getSession.bind(c.auth), gu = c.auth.getUser.bind(c.auth), oa = c.auth.onAuthStateChange.bind(c.auth);
      c.auth.getSession = async () => { const r = await gs(); return r.data && r.data.session ? { ...r, data: { session: alsPerson(r.data.session) } } : r; };
      c.auth.getUser = async (...x) => { const r = await gu(...x); return r.data && r.data.user && ST.person ? { ...r, data: { user: { ...r.data.user, id: ST.person } } } : r; };
      c.auth.onAuthStateChange = f => oa((e, s) => f(e, alsPerson(s))); return c; };
    const out = {}; Object.keys(lib).forEach(k => { out[k] = lib[k]; }); out.createClient = neu; out._kgTest = true; return out; };
  let lib = huelle(window.supabase); Object.defineProperty(window, 'supabase', { configurable: true, get: () => lib, set: v => { lib = huelle(v); } });

  // ---- Steuerung ----
  const T = window.KGTest = { ST, setze(o, ziel){ Object.assign(ST, o); sessionStorage.setItem(KEY, JSON.stringify(ST)); if(ziel) location.href = ziel; else location.reload(); },
    ende(ziel){ sessionStorage.removeItem(KEY); location.href = ziel || '/einsatzplaner-live-v1.html?zeit=1'; },
    client(){ return T._c = T._c || window.supabase.createClient(BASIS, 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P'); } };
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  async function balken(){
    if(window.top !== window) return;   // eingebettete Seiten: Balken nur aussen
    const st = document.createElement('style'); st.textContent = `#kgTest{position:fixed;top:0;left:0;right:0;height:38px;z-index:2147483000;background:#B3372A;color:#fff;display:flex;align-items:center;gap:10px;padding:0 12px;font:600 13px/1 -apple-system,"Segoe UI",Arial,sans-serif;box-sizing:border-box;overflow-x:auto;scrollbar-width:none}
      #kgTest *{box-sizing:border-box} #kgTest label{display:flex;align-items:center;gap:6px;font-weight:400;white-space:nowrap} #kgTest input,#kgTest select{height:26px;border:0;border-radius:6px;background:#fff;color:#323E4E;font:13px/1 -apple-system,"Segoe UI",Arial,sans-serif;padding:0 6px;max-width:170px}
      #kgTest a,#kgTest button{all:unset;cursor:pointer;white-space:nowrap;border:1px solid rgba(255,255,255,.6);border-radius:6px;height:26px;line-height:24px;padding:0 10px;font:600 12.5px/24px -apple-system,"Segoe UI",Arial,sans-serif} #kgTest .re{margin-left:auto;display:flex;gap:6px}
      html{--kg-test:38px} body{padding-top:38px!important} .app>.top{top:38px!important} #kgZk{top:38px!important} #umfBalken,#asBalken{display:none!important} @media(max-width:640px){#kgTest .lg{display:none}} @media print{#kgTest{display:none} body{padding-top:0!important}}`; document.head.appendChild(st);
    const b = document.createElement('div'); b.id = 'kgTest'; b.innerHTML = `<span>TEST</span><label><span class="lg">Heute ist</span><input type="date" id="kgTD" min="2027-01-02" max="2028-01-31" value="${ST.heute}" aria-label="Testdatum"></label><label><span class="lg">Ansicht als</span><select id="kgTP" aria-label="Ansicht als"><option value="">Ich (Büro)</option></select></label><span class="re"><a href="/zeit-test-live-v1.html">Testfälle</a><button type="button" id="kgTE">Beenden</button></span>`;
    document.body.appendChild(b);
    const oben = () => document.querySelectorAll("header.app").forEach(h => { if(/sticky|fixed/.test(getComputedStyle(h).position)) h.style.setProperty("top", "38px", "important"); }); oben(); setTimeout(oben, 1500);
    b.querySelector('#kgTD').onchange = e => { const v = e.target.value; if(v >= '2027-01-02' && v <= '2028-01-31') T.setze({ heute: v }); else e.target.value = ST.heute; };
    b.querySelector('#kgTP').onchange = e => T.setze({ person: e.target.value || null });
    b.querySelector('#kgTE').onclick = () => T.ende();
    if(!SEITEN.test(location.pathname)){ const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:38px 0 0;z-index:2147482000;background:#F5F7F9;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;font:15px/1.5 "Segoe UI",Arial,sans-serif;color:#323E4E;text-align:center;padding:20px';
      o.innerHTML = '<b style="font-size:18px">Dieses Tool gehört nicht zum Test.</b><a href="/zeit-test-live-v1.html" style="background:#323E4E;color:#fff;border-radius:8px;padding:10px 18px;text-decoration:none;font-weight:600">Zurück zur Testübersicht</a>'; document.body.appendChild(o); return; }
    for(let i = 0; i < 60 && !window.supabase; i++) await new Promise(r => setTimeout(r, 100));
    if(!window.supabase) return;
    const { data: l } = await T.personen();
    const s = b.querySelector('#kgTP'); (l || []).forEach(x => s.insertAdjacentHTML('beforeend', `<option value="${x.id}"${x.id === ST.person ? ' selected' : ''}>${esc(x.anzeigename || x.email)}</option>`));
  }
  // Personenliste immer als Büro laden (als Mitarbeitende sieht man nur sich selbst)
  T.alsBuero = async f => { const p = ST.person; ST.person = null; try { return await f(T.client()); } finally { ST.person = p; } };
  T.personen = () => T.alsBuero(c => c.from('benutzer').select('id,anzeigename,email').eq('aktiv', true).order('anzeigename').then(r => r));
  if(document.body) balken(); else document.addEventListener('DOMContentLoaded', balken);
})();
