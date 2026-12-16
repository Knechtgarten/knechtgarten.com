/* kg-film.js – Erklärfilme (2026-12-16): spielt die ECHTE Handy-Seite in einem Rahmen ab, mit erfundenen Daten.
   - Die Seite wird geladen, der Supabase-Baustein entfernt und durch eine Schein-Datenbank im Speicher ersetzt (schein()).
     fetch ist gesperrt: aus einem Film kann nie etwas in die echte Datenbank gelangen.
   - «Heute» ist fest (film.heute), damit der Film immer gleich aussieht.
   - Ein Finger tippt wirklich auf die Knöpfe. Ändert sich das Tool, ändert sich der Film mit; nur die Schritte müssen stimmen.
   Filme stehen in kg-filme.js: KG.filme = { zeit: { titel, seite, heute, daten(), rpc, schritte: [{ t: Text, f: async a => {} }] } }
   Schritt-Befehle: a.tipp(sel) · a.zeig(sel, ms) · a.rad(sel, text) · a.schreib(sel, text) · a.warte(ms) · a.oben() · a.db (Tabellen) */
(function(){
  const KG = window.KG = window.KG || {}, B = 375;
  const kopie = x => JSON.parse(JSON.stringify(x));

  // ---------- Schein-Datenbank: so viel von supabase-js, wie die Tools brauchen ----------
  function schein(db, rpc, ich){
    let nr = 1;
    const von = tab => { const flt = [], ord = []; let werte = null, art = 'lesen', konf = null, eins = false, grenze = null, ab = 0;
      const b = {
        select: () => b, insert: w => (art = 'neu', werte = w, b), update: w => (art = 'aendern', werte = w, b), delete: () => (art = 'weg', b),
        upsert: (w, o) => (art = 'upsert', werte = w, konf = (o && o.onConflict || 'id').split(','), b),
        eq: (k, v) => (flt.push(r => r[k] === v), b), neq: (k, v) => (flt.push(r => r[k] !== v), b),
        in: (k, l) => (flt.push(r => l.includes(r[k])), b), is: (k, v) => (flt.push(r => (r[k] ?? null) === v), b),
        not: (k, o, v) => (flt.push(r => (r[k] ?? null) !== v), b),
        gt: (k, v) => (flt.push(r => r[k] > v), b), gte: (k, v) => (flt.push(r => r[k] >= v), b), lt: (k, v) => (flt.push(r => r[k] < v), b), lte: (k, v) => (flt.push(r => r[k] <= v), b),
        or: () => b, contains: () => b, ilike: () => b, like: () => b, filter: () => b, match: () => b,
        order: (k, o) => (ord.push([k, !o || o.ascending !== false]), b), limit: n => (grenze = n, b), range: x => (ab = x, b), single: () => (eins = true, b), maybeSingle: () => (eins = true, b),
        then: (ok, no) => Promise.resolve().then(lauf).then(ok, no), catch: f => Promise.resolve().then(lauf).catch(f) };
      const lauf = () => { const T = db[tab] = db[tab] || [];
        const passt = r => flt.every(f => f(r)), jetzt = new Date().toISOString();
        if(art === 'neu' || art === 'upsert'){ [].concat(werte).forEach(w => { const alt = art === 'upsert' && T.find(r => konf.every(k => r[k] === w[k]));
          if(alt) Object.assign(alt, kopie(w)); else T.push({ id: 'neu' + nr++, erstellt_am: jetzt, ...kopie(w) }); }); return { data: null, error: null }; }
        if(art === 'aendern'){ T.filter(passt).forEach(r => Object.assign(r, kopie(werte))); return { data: null, error: null }; }
        if(art === 'weg'){ db[tab] = T.filter(r => !passt(r)); return { data: null, error: null }; }
        let l = T.filter(passt); ord.slice().reverse().forEach(([k, auf]) => l.sort((x, y) => (x[k] < y[k] ? -1 : x[k] > y[k] ? 1 : 0) * (auf ? 1 : -1)));
        l = l.slice(ab); if(grenze != null) l = l.slice(0, grenze); l = kopie(l);
        return { data: eins ? l[0] || null : l, error: null, count: l.length }; };
      return b; };
    const sitzung = { user: { id: ich, email: 'anna@muster.ch' } }, kanal = { on: () => kanal, subscribe: () => kanal, unsubscribe(){} };
    const c = { from: von, rpc: async (n, p) => ({ data: rpc && rpc[n] ? (await rpc[n](db, p || {})) ?? null : null, error: null }),
      auth: { getSession: async () => ({ data: { session: sitzung } }), getUser: async () => ({ data: { user: sitzung.user } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({ error: null }) },
      channel: () => kanal, removeChannel(){}, functions: { invoke: async () => ({ data: null, error: null }) },
      storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: null }), createSignedUrls: async () => ({ data: [], error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }), upload: async () => ({ data: null, error: null }) }) } };
    return { createClient: () => c };
  }

  // ---------- Abspieler ----------
  class Stopp extends Error {}
  KG.film = (box, film, meldung) => {
    let lauf = 0, amEnde = false, spielt = false, schnell = false, schritt = 0, seite = null;
    box.innerHTML = '<div class="kf-geraet"><div class="kf-innen"><div class="kf-finger"></div><div class="kf-ring"></div></div></div>';
    const geraet = box.firstElementChild, innen = geraet.firstElementChild, finger = innen.children[0], ring = innen.children[1];
    let H = 700, fr = null, db = null;
    // Höhe folgt dem Platz (Handy: schmaler Rahmen), Breite der Seite bleibt immer 375
    const passen = () => { const p = box.getBoundingClientRect(), s = Math.min(1.35, (p.height - 4) / 640, (p.width - 4) / B); H = Math.min(720, Math.max(560, (p.height - 4) / s));
      innen.style.cssText = `width:${B}px;height:${H}px;transform:scale(${s})`; geraet.style.width = B * s + 'px'; geraet.style.height = H * s + 'px'; };
    passen(); addEventListener('resize', passen);

    const melde = fertig => meldung({ schritt, spielt, text: film.schritte[schritt].t, anzahl: film.schritte.length, fertig: !!fertig });
    // Warten, das bei «Pause» stehen bleibt; im Schnelldurchlauf (Zurück/Springen) fast ohne Zeit
    const warte = (ms, l) => new Promise((ok, no) => { if(schnell) return setTimeout(() => l === lauf ? ok() : no(new Stopp()), 4); let rest = ms, t = performance.now();
      const tick = () => { if(l !== lauf) return no(new Stopp()); const n = performance.now(); if(spielt) rest -= Math.min(100, n - t); t = n; rest <= 0 ? ok() : setTimeout(tick, 25); }; tick(); });

    async function laden(l){
      if(fr) fr.remove(); finger.style.opacity = 0; ring.style.opacity = 0;
      seite = seite || await fetch('/' + film.seite, { cache: 'no-store' }).then(r => { if(!r.ok) throw new Error('Seite ' + r.status); return r.text(); });
      if(l !== lauf) throw new Stopp();
      fr = document.createElement('iframe'); fr.title = film.titel; fr.tabIndex = -1; fr.setAttribute('aria-hidden', 'true'); innen.prepend(fr);
      const w = fr.contentWindow, d = fr.contentDocument; db = film.daten();
      d.open();
      const jetzt = new Date(film.heute).getTime(), los = Date.now(), Echt = w.Date;
      w.Date = class extends Echt { constructor(...a){ a.length ? super(...a) : super(jetzt + (Date.now() - los)); } static now(){ return jetzt + (Date.now() - los); } };
      const merk = new Map(), lager = { getItem: k => merk.has(k) ? merk.get(k) : null, setItem: (k, v) => merk.set(k, String(v)), removeItem: k => merk.delete(k), clear: () => merk.clear() };
      ['localStorage', 'sessionStorage'].forEach(k => { try { Object.defineProperty(w, k, { value: lager, configurable: true }); } catch(e){} });
      w.fetch = () => Promise.reject(new Error('Film: kein Netz')); w.prompt = () => null; w.alert = () => {}; w.confirm = () => true; w.print = () => {};
      Object.entries(film.lager || {}).forEach(([k, v]) => merk.set(k, v));
      w.history.pushState = (...x) => w.history.replaceState(...x);   /* kein Film-Schritt im Verlauf der Anleitung */
      w.addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[href]'); if(l) e.preventDefault(); });   /* nie wegnavigieren */
      w.supabase = schein(db, film.rpc, film.ich);
      w.history.replaceState(null, '', '/' + film.seite + (film.frage || ''));
      d.write(seite.replace(/<script[^>]*supabase-js[^>]*><\/script>/gi, '').replace('</head>', '<style>*{scrollbar-width:none}::-webkit-scrollbar{display:none}</style></head>'));
      d.close();
      for(let i = 0; i < 200 && !d.querySelector(film.bereit); i++){ await new Promise(r => setTimeout(r, 50)); if(l !== lauf) throw new Stopp(); }
      if(!d.querySelector(film.bereit)) throw new Error('Seite startet nicht');
    }

    const befehle = l => { const d = () => fr.contentDocument;
      const suche = async s => { for(let i = 0; i < 60; i++){ const e = [...d().querySelectorAll(s)].find(x => x.offsetParent !== null || x.getClientRects().length); if(e) return e; await new Promise(r => setTimeout(r, 50)); if(l !== lauf) throw new Stopp(); } throw new Error('Nicht gefunden: ' + s); };
      const sichtbar = async e => { const r = e.getBoundingClientRect(); if(r.top < 110 || r.bottom > H - 90){ e.scrollIntoView({ block: 'center', behavior: schnell ? 'auto' : 'smooth' }); for(let i = 0, y = null; i < 20; i++){ await warte(120, l); const n = e.getBoundingClientRect().top; if(i > 1 && n === y) break; y = n; } } };
      const hin = async (x, y) => { finger.style.transition = schnell ? 'none' : ''; finger.style.opacity = 1; finger.style.transform = `translate(${x}px,${y}px)`; await warte(620, l); };
      const mitte = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const a = {
        db, warte: ms => warte(ms, l),
        tipp: async s => { const e = await suche(s); await sichtbar(e); await hin(...mitte(e)); finger.classList.add('druck'); await warte(170, l); e.click(); finger.classList.remove('druck'); await warte(450, l); },
        zeig: async (s, ms = 1800) => { const e = await suche(s); await sichtbar(e); const r = e.getBoundingClientRect(); finger.style.opacity = 0;
          ring.style.cssText = `opacity:1;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px`; await warte(ms, l); ring.style.opacity = 0; await warte(200, l); },
        // Drehrad: Finger zieht, Rad läuft in Schritten bis zum Wert
        rad: async (s, txt) => { const e = await suche(s), z = [...e.querySelectorAll('[data-j]')].find(x => x.textContent.trim() === txt); if(!z) throw new Error('Rad: ' + txt);
          await sichtbar(e); const [x, y] = mitte(e), ziel = +z.dataset.j * 44, start = e.scrollTop, n = Math.max(1, Math.round(Math.abs(ziel - start) / 4)), ri = Math.sign(ziel - start); await hin(x, y + 22 * ri); finger.classList.add('druck');
          e.style.scrollSnapType = 'none'; finger.style.transition = 'none';
          if(schnell) e.scrollTop = ziel; else for(let i = 1; i <= n; i++){ e.scrollTop = start + (ziel - start) * i / n; finger.style.transform = `translate(${x}px,${y + 22 * ri - 44 * ri * i / n}px)`; await warte(28, l); }
          e.scrollTop = ziel; e.style.scrollSnapType = ''; finger.classList.remove('druck'); finger.style.transition = ''; await warte(schnell ? 0 : 400, l); await new Promise(r => setTimeout(r, 90)); },
        schreib: async (s, txt) => { const e = await suche(s); await sichtbar(e); await hin(...mitte(e)); e.value = ''; for(const c of txt){ e.value += c; await warte(60, l); } e.dispatchEvent(new fr.contentWindow.Event('input', { bubbles: true })); await warte(300, l); },
        enter: async s => { const e = await suche(s); e.dispatchEvent(new fr.contentWindow.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await warte(600, l); },
        oben: async () => { fr.contentWindow.scrollTo({ top: 0, behavior: schnell ? 'auto' : 'smooth' }); await warte(400, l); } };
      return a; };

    // Ab Schritt n spielen: gleich weiter, sonst neu laden und die Schritte davor im Schnelldurchlauf
    async function ab(n){
      const l = ++lauf; n = Math.max(0, Math.min(film.schritte.length - 1, n)); geraet.classList.add('laedt');
      try { schnell = true; schritt = n; melde(); await laden(l); const a = befehle(l);
        for(let i = 0; i < n; i++) await film.schritte[i].f(a);
        schnell = false; geraet.classList.remove('laedt'); ring.style.opacity = 0;
        for(let i = n; i < film.schritte.length; i++){ schritt = i; melde(); const s = film.schritte[i], los = performance.now(); await warte(900, l); await s.f(a);
          await warte(Math.max(900, 1200 + s.t.length * 42 - (performance.now() - los)), l); }
        spielt = false; finger.style.opacity = 0; lauf++; amEnde = true; melde(true);
      } catch(e){ if(e instanceof Stopp) return; console.error('Film', e); spielt = false; geraet.classList.remove('laedt'); meldung({ fehler: e, schritt, spielt, anzahl: film.schritte.length, text: 'Der Film konnte nicht geladen werden.' }); lauf++; }
    }
    return { spiel: () => { spielt = true; if(amEnde || lauf === 0){ amEnde = false; ab(0); } else melde(); }, pause: () => { spielt = false; melde(); },
      springe: n => { amEnde = false; spielt = true; ab(n); }, schritt: () => schritt, spielt: () => spielt };
  };
})();
