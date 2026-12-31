/* kg-film.js – Erklärfilme (2026-12-16): spielt die ECHTE Handy-Seite in einem Rahmen ab, mit erfundenen Daten.
   - Die Seite wird geladen, der Supabase-Baustein entfernt und durch eine Schein-Datenbank im Speicher ersetzt (schein()).
     fetch ist gesperrt: aus einem Film kann nie etwas in die echte Datenbank gelangen.
   - «Heute» ist fest (film.heute), damit der Film immer gleich aussieht.
   - Ein Finger tippt wirklich auf die Knöpfe. Ändert sich das Tool, ändert sich der Film mit; nur die Schritte müssen stimmen.
   Filme stehen in kg-filme.js: KG.filme = { zeit: { titel, seite, heute, daten(), rpc, schritte: [{ t: Text, f: async a => {} }] } }
   PC-Film: breit: true (Seite 1200 px breit, Mauszeiger statt Finger) mit a.klick(ort, { rechts }) · a.zug(von, nach); ort = Selektor, { sel, rand: 'r' }
   oder im Planer { p: Person, tag: '2027-06-21', h: 0–1 Anteil des Tages }.
   Schritt-Befehle: a.zieh(sel, dx, dy) (dx = dy = 0: antippen bei Seiten mit Zieh-Logik) · a.wisch(sel, dx) · a.waehl(sel, wert) · a.drehen(quer) · a.tipp(sel) · a.zeig(sel, ms) · a.rad(sel, text) · a.schreib(sel, text) · a.warte(ms) · a.oben() · a.db (Tabellen) */
(function(){
  const KG = window.KG = window.KG || {}, B = 375;
  const kopie = x => JSON.parse(JSON.stringify(x));

  // ---------- Schein-Datenbank: so viel von supabase-js, wie die Tools brauchen ----------
  function schein(db, rpc, ich, bild, fn){   // bild(pfad) = erfundenes Bild als Daten-URL · fn = { 'edge-funktion': body => Antwort }
    let nr = 1;
    const von = tab => { const flt = [], ord = []; let werte = null, art = 'lesen', konf = null, eins = false, zurueck = false, grenze = null, ab = 0;
      const b = {
        select: () => (zurueck = true, b), insert: w => (art = 'neu', werte = w, b), update: w => (art = 'aendern', werte = w, b), delete: () => (art = 'weg', b),
        upsert: (w, o) => (art = 'upsert', werte = w, konf = (o && o.onConflict || 'id').split(','), b),
        eq: (k, v) => (flt.push(r => r[k] === v), b), neq: (k, v) => (flt.push(r => r[k] !== v), b),
        in: (k, l) => (flt.push(r => l.includes(r[k])), b), is: (k, v) => (flt.push(r => (r[k] ?? null) === v), b),
        not: (k, o, v) => (flt.push(r => (r[k] ?? null) !== v), b),
        gt: (k, v) => (flt.push(r => r[k] > v), b), gte: (k, v) => (flt.push(r => r[k] >= v), b), lt: (k, v) => (flt.push(r => r[k] < v), b), lte: (k, v) => (flt.push(r => r[k] <= v), b),
        // or: reine «k.ilike.%text%»-Listen (Kundensuche) und «k.eq.wert,k.cs.{wert}», sonst alles
        or: s => { const g = String(s).split(',').map(x => x.match(/^(\w+)\.(eq|cs)\.\{?([^{}]*)\}?$/)); if(g.every(Boolean)){ flt.push(r => g.some(m => m[2] === 'eq' ? String(r[m[1]]) === m[3] : (r[m[1]] || []).includes(m[3]))); return b; }
          const l = String(s).split(',').map(x => x.match(/^(\w+)\.ilike\.%(.*)%$/)); if(l.every(Boolean)) flt.push(r => l.some(m => String(r[m[1]] || '').toLowerCase().includes(m[2].toLowerCase()))); return b; }, contains: () => b, ilike: () => b, like: () => b, filter: () => b, match: () => b,
        order: (k, o) => (ord.push([k, !o || o.ascending !== false]), b), limit: n => (grenze = n, b), range: x => (ab = x, b), single: () => (eins = true, b), maybeSingle: () => (eins = true, b),
        then: (ok, no) => Promise.resolve().then(lauf).then(ok, no), catch: f => Promise.resolve().then(lauf).catch(f) };
      const aus = l => ({ data: zurueck ? kopie(eins ? l[0] || null : l) : null, error: null });
      const lauf = () => { const T = db[tab] = db[tab] || [];
        const passt = r => flt.every(f => f(r)), jetzt = new Date().toISOString();
        if(art === 'neu' || art === 'upsert'){ return aus([].concat(werte).map(w => { const alt = art === 'upsert' && T.find(r => konf.every(k => r[k] === w[k]));
          if(alt) return Object.assign(alt, kopie(w)); const r = { id: 'neu' + nr++, erstellt_am: jetzt, ...(db._std && db._std[tab]), ...kopie(w) }; T.push(r); return r; })); }
        if(art === 'aendern'){ const l = T.filter(passt); l.forEach(r => Object.assign(r, kopie(werte))); return aus(l); }
        if(art === 'weg'){ db[tab] = T.filter(r => !passt(r)); return { data: null, error: null }; }
        let l = T.filter(passt); ord.slice().reverse().forEach(([k, auf]) => l.sort((x, y) => (x[k] < y[k] ? -1 : x[k] > y[k] ? 1 : 0) * (auf ? 1 : -1)));
        l = l.slice(ab); if(grenze != null) l = l.slice(0, grenze); l = kopie(l);
        return { data: eins ? l[0] || null : l, error: null, count: l.length }; };
      return b; };
    const sitzung = { user: { id: ich, email: 'anna@muster.ch' } }, kanal = { on: () => kanal, subscribe: () => kanal, unsubscribe(){} };
    const c = { from: von, rpc: async (n, p) => ({ data: rpc && rpc[n] ? (await rpc[n](db, p || {})) ?? null : null, error: null }),
      auth: { getSession: async () => ({ data: { session: sitzung } }), getUser: async () => ({ data: { user: sitzung.user } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({ error: null }) },
      channel: () => kanal, removeChannel(){}, realtime: { setAuth: async () => {} }, functions: { invoke: async (n, o) => { if(fn && fn[n]) await new Promise(r => setTimeout(r, 900)); return { data: fn && fn[n] ? fn[n](o && o.body) : null, error: null }; } },
      storage: { from: () => ({ createSignedUrl: async p => ({ data: bild ? { signedUrl: bild(p) } : null, error: null }), createSignedUrls: async l => ({ data: bild ? l.map(p => ({ path: p, signedUrl: bild(p) })) : [], error: null }), remove: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }), upload: async () => ({ data: null, error: null }) }) } };
    return { createClient: () => c };
  }

  // ---------- Abspieler ----------
  class Stopp extends Error {}
  KG.filmSatz = t => t.replace(/[«»]/g, '').trim();   // so wird ein Satz gesprochen
  KG.film = (box, film, meldung) => {
    let lauf = 0, amEnde = false, spielt = false, schnell = false, schritt = 0; const seiten = {};
    box.innerHTML = '<div class="kf-geraet"><div class="kf-innen"><div class="kf-finger"></div><div class="kf-ring"></div><div class="kf-blase" aria-hidden="true"><i></i><span></span></div></div></div>';
    const geraet = box.firstElementChild, innen = geraet.firstElementChild, finger = innen.children[0], ring = innen.children[1];
    let H = 700, fr = null, db = null, quer = false; const W = film.breit ? 1200 : B; if(film.breit) finger.classList.add('maus');
    // Höhe folgt dem Platz (Handy: schmaler Rahmen), Breite der Seite bleibt immer 375
    const passen = () => { const p = box.getBoundingClientRect();
      if(film.breit){ const s = Math.min(1.2, (p.width - 4) / W, (p.height - 4) / 600); H = Math.min(760, Math.max(600, (p.height - 4) / s)); innen.style.cssText = `width:${W}px;height:${H}px;transform:scale(${s})`; geraet.style.width = W * s + 'px'; geraet.style.height = H * s + 'px'; return; }
      if(quer){ const s = Math.min(1.35, (p.width - 4) / 667, (p.height - 4) / B); H = B; innen.style.cssText = `width:667px;height:${B}px;transform:scale(${s})`; geraet.style.width = 667 * s + 'px'; geraet.style.height = B * s + 'px'; return; }
      const s = Math.min(1.35, (p.height - 4) / 640, (p.width - 4) / B); H = Math.min(720, Math.max(560, (p.height - 4) / s));
      innen.style.cssText = `width:${B}px;height:${H}px;transform:scale(${s})`; geraet.style.width = B * s + 'px'; geraet.style.height = H * s + 'px'; };
    passen(); addEventListener('resize', passen);

    // ---------- Sprechblase beim Punkt (film.blase, 2026-12-17) ----------
    // Pro Schritt: Blase erscheint bei der ersten Stelle, um die es geht, man liest (oder hört), erst dann bewegt sich der Punkt.
    // Sie steht still und springt nur, wenn sie die nächste Stelle verdeckt oder zu weit weg ist. Schritt-Optionen: weit = Abstand in px, wo = 'oben' | 'unten'
    const blase = innen.querySelector('.kf-blase'), bt = blase.querySelector('span'), bp = blase.querySelector('i');
    let bDa = false, bEl = null, bBox = null, bFrei = false;
    const bZeig = an => blase.classList.toggle('da', !!an && !!film.blase && !schnell);
    const bWeg = () => { bDa = false; bEl = null; bBox = null; bFrei = false; bZeig(false); };
    const bSetzen = e => { const S = film.schritte[schritt], s = geraet.getBoundingClientRect().width / (quer ? 667 : W) || 1, BW = quer ? 667 : W, gr = Math.min(BW - 20, 310 / s);
      bt.textContent = S.t; blase.style.fontSize = 17 / s + 'px'; blase.style.maxWidth = gr + 'px';
      const w = blase.offsetWidth, h = blase.offsetHeight, pf = 9 / s; let x = (BW - w) / 2, y = H - h - 14 / s, px = null, unter = false;
      if(e){ const r = e.getBoundingClientRect(), m = r.left + r.width / 2, my = r.top + r.height / 2, gross = r.height > H * .5;
        const ob = gross ? r.top : Math.min(r.top, my - 25), un = gross ? r.bottom : Math.max(r.bottom, my + 25), ab = pf + 8 + (S.weit || 0);
        const gO = ob - ab - h > 8, gU = un + ab + h < H - 8, oben = S.wo === 'oben' ? gO : S.wo === 'unten' ? !gU && gO : gO;
        if(oben) y = ob - ab - h; else if(gU){ y = un + ab; unter = true; }
        if(oben || gU){ px = m; x = Math.max(10, Math.min(BW - w - 10, m - w / 2)); } }
      y = Math.max(6, Math.min(H - h - 6, y)); blase.style.left = x + 'px'; blase.style.top = y + 'px'; bBox = { x, y, w, h };
      bp.style.display = px == null ? 'none' : ''; if(px != null){ const l = Math.max(16 / s, Math.min(w - 16 / s, px - x)); bp.style.cssText = `width:${pf * 2}px;height:${pf}px;left:${l - pf}px;${unter ? 'top' : 'bottom'}:${-pf}px;clip-path:polygon(${unter ? '50% 0,100% 100%,0 100%' : '0 0,100% 0,50% 100%'})`; } };
    const lesezeit = t => 700 + t.length * 36;

    // ---------- Stimme (film.stimme): gesprochene Sätze aus dem Bucket «film-ton», Dateiname = Prüfsumme aus Stimme + Satz (siehe Funktion film-stimme) ----------
    const TON = 'https://oalapdxinqlnzwxhyuzy.supabase.co/storage/v1/object/public/film-ton/', ton = new Audio(), tonUrl = new Map(); let tonAn = false, tonNr = 0, tonLaeuft = false;
    ton.preload = 'auto'; ton.onended = ton.onerror = () => { tonLaeuft = false; };
    const tonDatei = async t => { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(film.stimme + '|' + KG.filmSatz(t)))); return TON + [...b].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 20) + '.mp3'; };
    const tonHolen = t => { if(!tonUrl.has(t)) tonUrl.set(t, tonDatei(t).then(u => fetch(u)).then(r => r.ok ? r.blob() : null).then(b => b && URL.createObjectURL(b)).catch(() => null)); return tonUrl.get(t); };
    const tonStopp = () => { tonNr++; tonLaeuft = false; ton.pause(); };
    const sprich = async t => { tonStopp(); if(!tonAn || !film.stimme || schnell) return; const n = tonNr, u = await tonHolen(t); if(!u || n !== tonNr) return;
      ton.src = u; tonLaeuft = true; if(spielt) try { await ton.play(); } catch(e){ if(n === tonNr) tonLaeuft = false; } };

    const melde = fertig => meldung({ schritt, spielt, text: film.schritte[schritt].t, anzahl: film.schritte.length, fertig: !!fertig });
    // Warten, das bei «Pause» stehen bleibt; im Schnelldurchlauf (Zurück/Springen) fast ohne Zeit
    const warte = (ms, l) => new Promise((ok, no) => { if(schnell) return setTimeout(() => l === lauf ? ok() : no(new Stopp()), 4); let rest = ms, t = performance.now();
      const tick = () => { if(l !== lauf) return no(new Stopp()); const n = performance.now(); if(spielt) rest -= Math.min(100, n - t); t = n; rest <= 0 ? ok() : setTimeout(tick, 25); }; tick(); });

    // neu = { seite, frage, bereit }: mitten im Film auf eine andere Seite wechseln (Daten bleiben, alte Seite bleibt stehen, bis die neue da ist)
    async function laden(l, neu){
      const alt = neu ? fr : null, datei = neu ? neu.seite : film.seite, frage = neu ? neu.frage : film.frage, bereit = neu ? neu.bereit : film.bereit;
      if(fr && !neu) fr.remove(); ring.style.opacity = 0; if(!neu){ innen.querySelectorAll('iframe').forEach(x => x.remove()); quer = false; passen(); finger.style.opacity = 0; }
      const html = seiten[datei] = seiten[datei] || await fetch('/' + datei, { cache: 'no-store' }).then(r => { if(!r.ok) throw new Error('Seite ' + r.status); return r.text(); });
      if(l !== lauf) throw new Stopp();
      fr = document.createElement('iframe'); fr.title = film.titel; fr.tabIndex = -1; fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:absolute;inset:0'; innen.prepend(fr);
      const w = fr.contentWindow, d = fr.contentDocument; if(!neu) db = film.daten();
      d.open();
      const jetzt = new Date(film.heute).getTime(), los = Date.now(), Echt = w.Date;
      w.Date = class extends Echt { constructor(...a){ a.length ? super(...a) : super(jetzt + (Date.now() - los)); } static now(){ return jetzt + (Date.now() - los); } };
      const merk = new Map(), lager = { getItem: k => merk.has(k) ? merk.get(k) : null, setItem: (k, v) => merk.set(k, String(v)), removeItem: k => merk.delete(k), clear: () => merk.clear() };
      ['localStorage', 'sessionStorage'].forEach(k => { try { Object.defineProperty(w, k, { value: lager, configurable: true }); } catch(e){} });
      w.fetch = () => Promise.reject(new Error('Film: kein Netz')); w.prompt = () => null; w.alert = () => {}; w.confirm = () => true; w.print = () => {}; w.open = () => null;
      /* Standort: immer erfunden (Thun), nie der echte des Handys und keine Frage nach Freigabe */
      try { Object.defineProperty(w.navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: ok => setTimeout(() => ok({ coords: { latitude: 46.758, longitude: 7.628, accuracy: 8 } }), 700), watchPosition: () => 0, clearWatch(){} } }); } catch(e){}
      /* Nie das echte Mikrofon, kein Service Worker: film.sprich = Text, den die Spracheingabe «hört» */
      try { Object.defineProperty(w.navigator, 'serviceWorker', { configurable: true, value: { register: async () => ({}), addEventListener(){}, ready: new Promise(() => {}) } }); } catch(e){}
      if(film.sprich) w.SpeechRecognition = w.webkitSpeechRecognition = class { start(){ const t = film.sprich.split(' '); let i = 0; this.uhr = setInterval(() => { if(++i > t.length) return clearInterval(this.uhr); this.onresult && this.onresult({ results: [[{ transcript: t.slice(0, i).join(' ') }]] }); }, 260); } stop(){ clearInterval(this.uhr); this.onend && this.onend(); } };
      /* Nie die echte Kamera: film.kamera = Bildname (wie film.bild), daraus wird ein stehendes Videobild. Die Seite gilt dann als Handy, auch wenn man den Film am PC ansieht */
      if(film.kamera){ const c = document.createElement('canvas'), i = new Image(); c.width = 900; c.height = 1200; i.src = film.bild(film.kamera); const x = c.getContext('2d'), uhr = setInterval(() => { if(!fr || fr.contentWindow !== w) return clearInterval(uhr); if(i.complete) x.drawImage(i, 60, 0, 360, 480, 0, 0, 900, 1200); }, 120);
        Object.defineProperty(w.navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => c.captureStream(10) } }); try { w.navigator.vibrate = () => {}; } catch(e){}
        const mm = w.matchMedia.bind(w); w.matchMedia = q => /pointer: ?coarse/.test(q) ? { matches: true, addEventListener(){}, removeEventListener(){} } : mm(q); }
      if(film.breit){ const mm = w.matchMedia.bind(w); w.matchMedia = q => /pointer: ?coarse|hover: ?none/.test(q) ? { matches: false, addEventListener(){}, addListener(){}, removeEventListener(){} } : mm(q); }
      Object.entries(film.lager || {}).forEach(([k, v]) => merk.set(k, v));
      // Eigener kleiner Verlauf: kein Film-Schritt im Verlauf der Anleitung, «Zurück» in der Seite geht trotzdem
      const vl = [null], ers = w.history.replaceState.bind(w.history), adr = u => { if(u != null) try { ers(null, '', u); } catch(e){} };
      Object.defineProperty(w.history, 'state', { get: () => vl[vl.length - 1], configurable: true });
      w.history.pushState = (s, t, u) => { vl.push(s); adr(u); }; w.history.replaceState = (s, t, u) => { vl[vl.length - 1] = s; adr(u); };
      w.history.back = () => setTimeout(() => { if(vl.length > 1) vl.pop(); w.dispatchEvent(new w.PopStateEvent('popstate', { state: vl[vl.length - 1] })); }, 0);
      w.addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[href]'); if(l) e.preventDefault(); });   /* nie wegnavigieren */
      const kl = w.HTMLInputElement.prototype.click; w.HTMLInputElement.prototype.click = function(){ if(this.type !== 'file') kl.call(this); };   /* nie die echte Dateiauswahl öffnen */
      w.supabase = schein(db, film.rpc, film.ich, film.bild, film.fn);
      w.history.replaceState(null, '', '/' + (neu && neu.pfad || datei) + (frage || ''));
      d.write(html.replace(/<script[^>]*supabase-js[^>]*><\/script>/gi, '').replace('</head>', '<style>*{scrollbar-width:none}::-webkit-scrollbar{display:none}</style></head>'));
      d.close();
      for(let i = 0; i < 200 && !d.querySelector(bereit); i++){ await new Promise(r => setTimeout(r, 50)); if(l !== lauf) throw new Stopp(); }
      if(!d.querySelector(bereit)) throw new Error('Seite startet nicht: ' + datei);
      if(alt){ await new Promise(r => setTimeout(r, 120)); alt.remove(); }
      if(film.bereitKlick && !neu){ await new Promise(r => setTimeout(r, 150)); d.querySelector(film.bereitKlick).click(); }
    }

    // Blase zur Stelle e (null = unten in der Mitte); beim ersten Mal im Schritt lesen/zuhören lassen
    let bAus = false;   // a.leise: nebenbei handeln, ohne Blase
    const bei = async (e, l) => { if(!film.blase || schnell || bAus) return; const S = film.schritte[schritt];
      if(!bDa){ bDa = true; bEl = e; if(!e) finger.style.opacity = 0; bSetzen(e); bZeig(true); [250, 600, 1100].forEach(ms => setTimeout(() => { if(e && l === lauf && bDa && bEl === e && (e.ort || e.isConnected)) bSetzen(e); }, ms));   /* Seite rutscht noch: Blase geht mit */ await sprich(S.t); bFrei = true;
        if(tonLaeuft){ await new Promise(r => setTimeout(r, 150)); const ziel = Math.min(6000, (isFinite(ton.duration) ? ton.duration * 1000 : lesezeit(S.t)) * .7); await warte(ziel, l); } else await warte(lesezeit(S.t), l); return; }
      if(!e || e === bEl) return; const r = e.getBoundingClientRect(), b = bBox, my = r.top + r.height / 2, deckt = b.x < r.right + 6 && b.x + b.w > r.left - 6 && b.y < Math.max(r.bottom, my + 25) && b.y + b.h > Math.min(r.top, my - 25);
      const weg = Math.max(0, b.y - r.bottom, r.top - b.y - b.h); bEl = e; if(deckt || weg > H * .35 || !blase.classList.contains('da')){ bZeig(false); await warte(180, l); bSetzen(e); bZeig(true); await warte(250, l); } };
    // Stelle ist weg (neue Ansicht offen): Blase ausblenden, damit man die neue Ansicht sieht
    const bPruefen = () => { if(!film.blase || !bFrei || !spielt || !bEl || bEl.ort) return; const r = bEl.getBoundingClientRect(), o = fr.contentDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(!bEl.isConnected || !r.width || bEl.ownerDocument !== fr.contentDocument || (o && !bEl.contains(o) && !o.contains(bEl))) bZeig(false); };

    const befehle = l => { const d = () => fr.contentDocument;
      const suche = async s => { for(let i = 0; i < 60; i++){ const e = [...d().querySelectorAll(s)].find(x => x.offsetParent !== null || x.getClientRects().length); if(e) return e; await new Promise(r => setTimeout(r, 50)); if(l !== lauf) throw new Stopp(); } throw new Error('Nicht gefunden: ' + s); };
      const sichtbar = async e => { await rollen(e); await bei(e, l); };
      const rollen = async e => { const r = e.getBoundingClientRect(); if(film.breit){ if(r.top < 0 || r.bottom > H){ e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); await warte(200, l); } return; } if(r.top < 110 || r.bottom > H - 90){ e.scrollIntoView({ block: 'center', behavior: schnell ? 'auto' : 'smooth' }); for(let i = 0, y = null; i < 20; i++){ await warte(120, l); const n = e.getBoundingClientRect().top; if(i > 3 && n === y) break; y = n; }
        const q = e.getBoundingClientRect(); if(q.bottom > H - 88 && q.top > 130 || q.top < 60) e.scrollIntoView({ block: 'center' });   /* langsames Gerät: sonst direkt hin */ } };
      const hin = async (x, y) => { finger.style.transition = schnell ? 'none' : ''; finger.style.opacity = 1; finger.style.transform = `translate(${x}px,${y}px)`; await warte(620, l); };
      const mitte = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      // zum Element; rutscht es unterwegs noch (sanftes Scrollen), nochmals nachfahren
      const auf = async e => { for(let i = 0; i < 4; i++){ const [x, y] = mitte(e); await hin(x, y); const [u, v] = mitte(e); if(Math.hypot(u - x, v - y) < 3) break; } return mitte(e); };
      // PC: Ort auf der Seite → [x, y]; im Planer über Person und Tag
      const punkt = async o => { if(typeof o === 'string') o = { sel: o }; const w = fr.contentWindow;
        if(o.p){ const n = (await suche(`.lane[data-mid="${o.p}"]`)).getBoundingClientRect(), t = d().querySelectorAll('#tl .hlane .hc.t2')[Math.round((new Date(o.tag + 'T12:00') - new Date(film.d0 + 'T12:00')) / 864e5)].getBoundingClientRect();
          const x = t.left + t.width * (o.h ?? .5), y = n.top + Math.min(n.height, 24) / 2, r = { left: x - 4, right: x + 4, width: 8, top: n.top, bottom: n.bottom, height: n.height }; await bei({ ort: 1, getBoundingClientRect: () => r }, l); return [x, y]; }   // film.d0 = erster Tag in der Kopfzeile
        const e = await suche(o.sel); await sichtbar(e); const r = e.getBoundingClientRect(); return [o.rand === 'r' ? r.right - 3 : o.rand === 'l' ? r.left + 3 : o.x != null ? r.left + o.x : r.left + r.width / 2, r.top + r.height / 2]; };
      const maus = (t, x, y, knopf = 0) => { const w = fr.contentWindow, z = d().elementFromPoint(x, y) || d().body, K = /^pointer/.test(t) ? w.PointerEvent : w.MouseEvent;
        z.dispatchEvent(new K(t, { bubbles: true, cancelable: true, pointerType: 'mouse', pointerId: 1, button: t === 'pointermove' ? -1 : knopf, buttons: t === 'pointerdown' || t === 'pointermove' ? 1 : 0, clientX: x, clientY: y })); return z; };
      const a = {
        klick: async (o, { rechts } = {}) => { let [x, y] = await punkt(o); await hin(x, y); [x, y] = await punkt(o); finger.classList.add(rechts ? 'rechts' : 'druck'); await warte(170, l); const k = rechts ? 2 : 0;
          const z = maus('pointerdown', x, y, k); if(rechts) maus('contextmenu', x, y, 2); maus('pointerup', x, y, k); if(!rechts){ const n = d().elementFromPoint(x, y); if(n === z) n.dispatchEvent(new fr.contentWindow.MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); if(n && n.focus && /^(INPUT|TEXTAREA)$/.test(n.tagName)) n.focus({ preventScroll: true }); }
          await warte(rechts ? 260 : 0, l); finger.classList.remove('druck', 'rechts'); await warte(500, l); },
        zug: async (von, nach) => { const [x, y] = await punkt(von), [u, v] = Array.isArray(nach) ? [x + nach[0], y + nach[1]] : await punkt(nach); await hin(x, y); finger.classList.add('druck'); maus('pointerdown', x, y); await warte(300, l); finger.style.transition = 'none'; const n = schnell ? 5 : 36;
          for(let i = 1; i <= n; i++){ const q = i / n, f = q * q * (3 - 2 * q), px = x + (u - x) * f, py = y + (v - y) * f; finger.style.transform = `translate(${px}px,${py}px)`; maus('pointermove', px, py); await warte(28, l); }
          await warte(300, l); finger.style.transition = ''; maus('pointerup', u, v); finger.classList.remove('druck'); await new Promise(r => setTimeout(r, 60)); await warte(600, l); },
        db, warte: async ms => { if(!bDa && !bAus) await bei(null, l); bPruefen(); await warte(ms, l); },
        tipp: async s => { const e = await suche(s); await sichtbar(e); await auf(e); finger.classList.add('druck'); await warte(170, l); e.click(); finger.classList.remove('druck'); await warte(450, l); },
        // Nebenbei antippen, ohne dass die Blase mitgeht (z. B. zurück am Ende eines Schritts)
        leise: async f => { bZeig(false); bAus = true; try { await f(); } finally { bAus = false; } },
        warte0: ms => warte(ms, l),   // warten, bevor die Blase kommt
        still: async s => { bZeig(false); const e = await suche(s); await rollen(e); await auf(e); finger.classList.add('druck'); await warte(170, l); e.click(); finger.classList.remove('druck'); await warte(450, l); },
        zeig: async (s, ms = 1800) => { const e = await suche(s); await sichtbar(e); finger.style.opacity = 0;
          const setzen = () => { const r = e.getBoundingClientRect(), B2 = quer ? 667 : W, li = Math.max(3, r.left - 5), ob = Math.max(3, r.top - 5), re = Math.min(B2 - 3, r.right + 5), un = Math.min(H - 3, r.bottom + 5);   // nie über den Rand
          ring.style.cssText = `opacity:1;left:${li}px;top:${ob}px;width:${re - li}px;height:${un - ob}px`; };
          setzen(); for(let t = 0; t < ms; t += 100){ await warte(100, l); setzen(); if(schnell) break; } ring.style.opacity = 0;   /* Rahmen läuft mit, solange die Seite noch rollt */ await warte(200, l); },
        // Drehrad: Finger zieht, Rad läuft in Schritten bis zum Wert
        rad: async (s, txt) => { const e = await suche(s), z = [...e.querySelectorAll('[data-j]')].find(x => x.textContent.trim() === txt); if(!z) throw new Error('Rad: ' + txt);
          await sichtbar(e); const [x, y] = mitte(e), ziel = +z.dataset.j * 44, start = e.scrollTop, n = Math.max(1, Math.round(Math.abs(ziel - start) / 4)), ri = Math.sign(ziel - start); await hin(x, y + 22 * ri); finger.classList.add('druck');
          e.style.scrollSnapType = 'none'; finger.style.transition = 'none';
          if(schnell) e.scrollTop = ziel; else for(let i = 1; i <= n; i++){ e.scrollTop = start + (ziel - start) * i / n; finger.style.transform = `translate(${x}px,${y + 22 * ri - 44 * ri * i / n}px)`; await warte(28, l); }
          e.scrollTop = ziel; e.style.scrollSnapType = ''; finger.classList.remove('druck'); finger.style.transition = ''; await warte(schnell ? 0 : 400, l); await new Promise(r => setTimeout(r, 90)); },
        schreib: async (s, txt) => { const e = await suche(s); await sichtbar(e); await hin(...mitte(e)); e.value = ''; for(const c of txt){ e.value += c; await warte(60, l); } e.dispatchEvent(new fr.contentWindow.Event('input', { bubbles: true })); await warte(300, l); },
        // Ziehen mit gedrücktem Finger (Maus-Ereignisse, weil die Seiten Touch und Maus getrennt behandeln)
        zieh: async (s, dx = 0, dy = 0) => { const e = await suche(s); if(dx || dy || !schnell) await sichtbar(e); const w = fr.contentWindow, [x, y] = await auf(e), pe = (t, px, py, z) => z.dispatchEvent(new w.PointerEvent(t, { bubbles: true, cancelable: true, pointerType: 'mouse', pointerId: 1, button: 0, buttons: t === 'pointerup' ? 0 : 1, clientX: px, clientY: py }));
          finger.classList.add('druck'); pe('pointerdown', x, y, e);
          if(dx || dy){ await warte(500, l); finger.style.transition = 'none'; const n = schnell ? 4 : 34;
            for(let i = 1; i <= n; i++){ const q = i / n, f = q * q * (3 - 2 * q); finger.style.transform = `translate(${x + dx * f}px,${y + dy * f}px)`; pe('pointermove', x + dx * f, y + dy * f, d().body); await warte(28, l); }
            await warte(350, l); finger.style.transition = ''; } else await warte(120, l);
          pe('pointerup', x + dx, y + dy, d().body); finger.classList.remove('druck'); await warte(500, l); },
        wisch: async (s, dx) => { const e = await suche(s), [x, y0] = mitte(e), y = Math.min(y0, H * .6), w = fr.contentWindow, te = (t, px) => { const v = new w.Event(t, { bubbles: true, cancelable: true }), p = [{ clientX: px, clientY: y }]; Object.defineProperty(v, 'touches', { value: t === 'touchend' ? [] : p }); Object.defineProperty(v, 'changedTouches', { value: p }); e.dispatchEvent(v); };
          if(!bDa) await bei(null, l); await hin(x - dx / 2, y); finger.classList.add('druck'); te('touchstart', x - dx / 2); await warte(170, l); finger.style.transform = `translate(${x + dx / 2}px,${y}px)`; await warte(480, l); te('touchmove', x + dx / 2); te('touchend', x + dx / 2); finger.classList.remove('druck'); await warte(500, l); },
        waehl: async (s, wert) => { const e = await suche(s); await sichtbar(e); await hin(...mitte(e)); finger.classList.add('druck'); await warte(170, l); e.value = wert; e.dispatchEvent(new fr.contentWindow.Event('change', { bubbles: true })); finger.classList.remove('druck'); await warte(500, l); },
        // «Aufgenommenes» Foto in ein Datei-Feld legen (Bild = film.bild(pfad))
        foto: async (s, pfad) => { const w = fr.contentWindow, i = new Image(); i.src = film.bild(pfad); await i.decode(); const c = document.createElement('canvas'); c.width = 480; c.height = 480; c.getContext('2d').drawImage(i, 0, 0, 480, 480);
          const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), dt = new w.DataTransfer(), e = d().querySelector(s); dt.items.add(new w.File([b], 'foto.jpg', { type: 'image/jpeg', lastModified: w.Date.now() - 1000 })); e.files = dt.files; e.dispatchEvent(new w.Event('change', { bubbles: true })); await warte(400, l); },
        // Link antippen und die Seite dahinter laden (Links selber sind im Film gesperrt) · pfad = Adresse, wenn sie anders heisst als die Datei (Maschinen)
        seite: async (s, datei, frage, bereit, pfad) => { if(s) await a.tipp(s); await laden(l, { seite: datei, frage, bereit, pfad }); await warte(300, l); },
        drehen: async q => { const neu = !bDa && !bAus; if(neu) await bei(null, l); bZeig(false); finger.style.opacity = 0; ring.style.opacity = 0; geraet.style.transition = innen.style.transition = 'none'; quer = q; passen(); await new Promise(r => setTimeout(r, 320)); if(neu && film.blase){ bSetzen(null); bZeig(true); } await warte(500, l); },
        enter: async s => { const e = await suche(s); e.dispatchEvent(new fr.contentWindow.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await warte(600, l); },
        oben: async () => { fr.contentWindow.scrollTo({ top: 0, behavior: schnell ? 'auto' : 'smooth' }); await warte(400, l); } };
      return a; };

    // Ab Schritt n spielen: gleich weiter, sonst neu laden und die Schritte davor im Schnelldurchlauf
    async function ab(n){
      const l = ++lauf; tonStopp(); bWeg(); bAus = false; n = Math.max(0, Math.min(film.schritte.length - 1, n)); geraet.classList.add('laedt');
      try { schnell = true; schritt = n; melde(); await laden(l); const a = befehle(l);
        for(let i = 0; i < n; i++) await film.schritte[i].f(a);
        schnell = false; geraet.classList.remove('laedt'); ring.style.opacity = 0;
        for(let i = n; i < film.schritte.length; i++){ schritt = i; melde(); const s = film.schritte[i], los = performance.now();
          if(film.blase){ bWeg(); await warte(250, l); if(tonAn && film.schritte[i + 1]) tonHolen(film.schritte[i + 1].t); await s.f(a); if(!bDa) await bei(null, l); bPruefen(); for(let k = 0; k < 120 && tonLaeuft; k++) await warte(100, l); await warte(700, l); continue; }
          await warte(900, l); await s.f(a);
          await warte(Math.max(900, 1200 + s.t.length * 42 - (performance.now() - los)), l); }
        spielt = false; finger.style.opacity = 0; lauf++; amEnde = true; melde(true);
      } catch(e){ if(e instanceof Stopp) return; console.error('Film', e); spielt = false; geraet.classList.remove('laedt'); meldung({ fehler: e, schritt, spielt, anzahl: film.schritte.length, text: 'Der Film konnte nicht geladen werden.' }); lauf++; }
    }
    return { spiel: () => { spielt = true; if(amEnde || lauf === 0){ amEnde = false; ab(0); } else { if(tonLaeuft) ton.play().catch(() => { tonLaeuft = false; }); melde(); } }, pause: () => { spielt = false; ton.pause(); if(bDa) bZeig(true); melde(); },
      // Muss aus einem Klick kommen (Handys erlauben Ton nur so)
      ton: an => { tonAn = an; if(!an) return tonStopp(); const S = film.schritte[schritt]; tonHolen(S.t); if(!amEnde && lauf) sprich(S.t); },
      springe: n => { amEnde = false; spielt = true; ab(n); }, schritt: () => schritt, spielt: () => spielt };
  };
})();
