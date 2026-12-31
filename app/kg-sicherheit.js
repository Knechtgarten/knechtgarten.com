/* kg-sicherheit.js – Arbeitssicherheit auf dem Handy (2026-12-15)
   KG.sicherheit.balken(el, sb) – interne Kurse der angemeldeten Person, die noch nicht quittiert sind, als Balken.
   Antippen = Kurs ansehen und quittieren (RPC as_quittieren, Zeitstempel = Nachweis gegenüber der SUVA).
   Tabellen: as_kurs, as_teilnahme (Planer › Sicherheit) */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ic = (n, s = 16) => KG.icon(n, s);
  const datum = v => { if(!v) return ''; const [j, m, t] = String(v).slice(0, 10).split('-'); return `${+t}.${+m}.${j}`; };
  const zeit = k => datum(k.von) + (k.bis && k.bis !== k.von ? ' – ' + datum(k.bis) : '');
  const CSS = `
.asq-b{display:flex;align-items:center;gap:10px;margin:0 0 8px;padding:11px 13px;border-radius:12px;background:#FBE7C6;border:1px solid #EFC98A;color:#4A3300;font:inherit;font-size:14.5px;text-align:left;width:100%;box-sizing:border-box;cursor:pointer;}
.asq-b b{font-weight:600;} .asq-b small{display:block;color:#6B5420;font-size:12.5px;margin-top:1px;} .asq-b .asq-r{margin-left:auto;color:#8B7A55;display:inline-flex;} .asq-b .asq-r svg{transform:rotate(-90deg);} .asq-b .asq-ic{display:inline-flex;flex:none;}
.asq-ov{position:fixed;inset:0;z-index:1400;background:rgba(35,43,53,.4);display:flex;align-items:flex-end;justify-content:center;}
.asq-sh{background:#F5F7F9;width:min(520px,100%);max-height:94vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px 16px 22px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;color:#323E4E;}
@media (min-width:700px){ .asq-ov{align-items:center;} .asq-sh{border-radius:16px;} }
.asq-kopf{display:flex;align-items:flex-start;gap:10px;} .asq-kopf h2{margin:0;font-size:19px;flex:1;} .asq-kopf small{display:block;font-size:13px;color:#6B7079;font-weight:400;margin-top:2px;}
.asq-x{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;border:1px solid #DDE2E8;background:#fff;display:inline-flex;align-items:center;justify-content:center;color:#6B7079;flex:none;}
.asq-k{background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:12px 14px;font-size:14.5px;line-height:1.45;white-space:pre-line;}
.asq-ok{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:12px 14px;font-size:14.5px;cursor:pointer;}
.asq-ok input{width:22px;height:22px;margin:0;flex:none;accent-color:#323E4E;}
.asq-go{all:unset;box-sizing:border-box;text-align:center;background:#323E4E;color:#fff;border-radius:12px;padding:15px;font-size:16px;font-weight:700;cursor:pointer;} .asq-go[disabled]{opacity:.45;cursor:default;}
.asq-fn{font-size:12px;color:#6B7079;text-align:center;}
.asq-t{font-size:12.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6B7079;margin-top:4px;}
.asq-fr{background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;font-size:14.5px;} .asq-fr.falsch{border-color:#A63A52;box-shadow:inset 0 0 0 1px #A63A52;}
.asq-a{all:unset;box-sizing:border-box;cursor:pointer;border:1px solid #DDE2E8;border-radius:10px;padding:10px 12px;font-size:14.5px;background:#fff;} .asq-a.on{background:#D6E7F4;border-color:#323E4E;font-weight:600;}
.asq-msg{color:#A63A52;font-size:13.5px;} .asq-msg:empty{display:none;}`;
  let cssDa = false; const css = () => { if(cssDa) return; cssDa = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };

  async function balken(el, sb, nachher){
    if(!el) return; css();
    const { data: { session } } = await sb.auth.getSession(); if(!session) return;
    const heute = new Date(), hs = `${heute.getFullYear()}-${String(heute.getMonth() + 1).padStart(2, '0')}-${String(heute.getDate()).padStart(2, '0')}`;
    const { data: ps } = await sb.from('planer_person').select('id').eq('benutzer_id', session.user.id);
    const pids = (ps || []).map(p => p.id); if(!pids.length){ el.innerHTML = ''; return; }
    const { data: tn, error } = await sb.from('as_teilnahme').select('id,kurs_id,quittiert_am,teilgenommen').in('person_id', pids).is('quittiert_am', null);
    if(error || !tn || !tn.length){ el.innerHTML = ''; return; }
    const { data: ks } = await sb.from('as_kurs').select('*').in('id', [...new Set(tn.map(t => t.kurs_id))]).eq('art', 'intern').lte('von', hs).order('von');
    const K = new Map((ks || []).map(k => [k.id, k])), offen = tn.filter(t => t.teilgenommen !== false && K.has(t.kurs_id)).sort((a, b) => K.get(a.kurs_id).von.localeCompare(K.get(b.kurs_id).von));
    if(!offen.length){ el.innerHTML = ''; return; }
    el.innerHTML = offen.map(t => { const k = K.get(t.kurs_id);
      return `<button type="button" class="asq-b" data-asq="${t.id}"><span class="asq-ic">${ic('check', 18)}</span><span><b>Kurs quittieren: ${esc(k.titel)}</b><small>${esc(zeit(k))} · bitte bestätigen</small></span><span class="asq-r">${ic('chev', 14)}</span></button>`; }).join('');
    el.querySelectorAll('[data-asq]').forEach(b => b.onclick = () => { const t = offen.find(x => x.id === b.dataset.asq); quittieren(t, K.get(t.kurs_id), sb, () => { balken(el, sb, nachher); if(nachher) nachher(); }); });
  }

  function quittieren(t, k, sb, fertig){
    css(); const ov = document.createElement('div'); ov.className = 'asq-ov';
    const F = Array.isArray(k.fragen) ? k.fragen : [], W = F.map(() => null);   // Kontrollfragen (2026-12-15)
    ov.innerHTML = `<div class="asq-sh" role="dialog" aria-modal="true" aria-label="Kurs quittieren">
      <div class="asq-kopf"><h2>${esc(k.titel)}<small>Interner Kurs · ${esc(zeit(k))}${k.ort ? ' · ' + esc(k.ort) : ''}${k.referent ? '<br>Referent/in: ' + esc(k.referent) : ''}</small></h2><button type="button" class="asq-x" data-zu aria-label="Schliessen">${ic('x', 16)}</button></div>
      ${k.inhalt ? `<div class="asq-k">${esc(k.inhalt)}</div>` : ''}
      ${F.length ? `<div class="asq-t">Kontrollfragen · alle richtig beantworten</div>${F.map((q, i) => `<div class="asq-fr" data-fr="${i}"><b>${i + 1}. ${esc(q.frage)}</b>${q.antworten.map((a, j) => `<button type="button" class="asq-a" data-q="${i}" data-a="${j}">${esc(a)}</button>`).join('')}</div>`).join('')}<div class="asq-msg" id="asqMsg"></div>` : ''}
      <label class="asq-ok"><input type="checkbox" id="asqCb"><span>Ich habe am Kurs teilgenommen und den Inhalt verstanden. Ich halte mich an die Regeln.</span></label>
      <button type="button" class="asq-go" id="asqGo" disabled>Quittieren</button>
      <div class="asq-fn">Gespeichert mit deinem Namen und der Zeit · lässt sich nicht mehr ändern</div></div>`;
    document.body.appendChild(ov);
    const zu = () => ov.remove(), go = ov.querySelector('#asqGo');
    ov.onclick = e => { if(e.target === ov) zu(); }; ov.querySelector('[data-zu]').onclick = zu;
    const cb = ov.querySelector('#asqCb'), msg = ov.querySelector('#asqMsg');
    const bereit = () => { go.disabled = !cb.checked || W.some(x => x === null); };
    cb.onchange = bereit;
    ov.querySelectorAll('.asq-a').forEach(b => b.onclick = () => { const q = +b.dataset.q; W[q] = +b.dataset.a;
      ov.querySelectorAll(`.asq-a[data-q="${q}"]`).forEach(x => x.classList.toggle('on', x === b)); ov.querySelector(`[data-fr="${q}"]`).classList.remove('falsch'); if(msg) msg.textContent = ''; bereit(); });
    go.onclick = async () => { go.disabled = true; go.textContent = 'Wird gespeichert …';
      const { data, error } = await sb.rpc('as_quittieren', { p_teilnahme: t.id, p_antworten: F.length ? W : null });
      if(error){ go.textContent = 'Quittieren'; bereit(); alert(error.message || 'Speichern fehlgeschlagen'); return; }
      if(!data){ go.textContent = 'Quittieren';   // nicht alle richtig: falsche markieren, nochmals versuchen
        F.forEach((q, i) => { if(W[i] !== q.richtig){ ov.querySelector(`[data-fr="${i}"]`).classList.add('falsch'); W[i] = null; ov.querySelectorAll(`.asq-a[data-q="${i}"]`).forEach(x => x.classList.remove('on')); } });
        if(msg) msg.textContent = 'Nicht alle Antworten sind richtig. Die markierten Fragen bitte nochmals beantworten.'; bereit(); ov.querySelector('.falsch')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      zu(); if(fertig) fertig(); };
  }


  // ---------- Notfallkarte (2026-12-15): Notruf, Standort der Baustelle (LV95 für Rega), nächste Spitäler, Firmen-Notfallnummern ----------
  const NF_CSS = `
.asn-kk{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:#A63A52;color:#fff;flex:none;text-decoration:none;box-shadow:0 0 0 2px rgba(255,255,255,.18);}
.asn-b{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;margin:0 0 10px;padding:12px;border:0;border-radius:12px;background:#7A2638;color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer;min-height:46px;}
.asn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.asn-n{display:block;text-decoration:none;text-align:center;border-radius:12px;padding:10px 6px;background:#fff;border:1px solid #E1E5E9;color:#323E4E;}
.asn-n b{display:block;font-size:20px;} .asn-n span{font-size:12.5px;color:#6B7079;}
.asn-n.rot{background:#7A2638;border-color:#7A2638;color:#fff;} .asn-n.rot b{font-size:26px;} .asn-n.rot span{color:#F4CDD5;}
.asn-k{background:#fff;border:1px solid #E1E5E9;border-radius:12px;padding:12px 14px;font-size:14.5px;display:flex;flex-direction:column;gap:4px;}
.asn-k small{color:#6B7079;font-size:12.5px;} .asn-k .t{font-size:12px;color:#6B7079;text-transform:uppercase;letter-spacing:.04em;font-weight:600;}
.asn-r{display:flex;align-items:center;gap:10px;} .asn-r > div{flex:1;min-width:0;}
.asn-go{flex:none;text-decoration:none;background:#323E4E;color:#fff;border-radius:9px;padding:9px 12px;font-size:14px;font-weight:600;}
.asn-tel{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid #EEF1F4;} .asn-tel:first-of-type{border-top:0;} .asn-tel a{color:#323E4E;font-weight:600;text-decoration:none;}
.asn-orte{display:flex;gap:6px;flex-wrap:wrap;} .asn-orte button{all:unset;cursor:pointer;padding:7px 12px;border-radius:18px;border:1px solid #D7DCE2;background:#fff;font-size:13.5px;} .asn-orte button[aria-pressed="true"]{background:#323E4E;color:#fff;border-color:#323E4E;}
.asn-lk{all:unset;cursor:pointer;color:#323E4E;font-weight:600;font-size:14px;text-decoration:underline;} .asn-aus{opacity:.55;cursor:pointer;} .asn-bs .asn-bsz{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:1px;padding:8px 10px;border:1px solid #E1E5E9;border-radius:10px;background:#fff;} .asn-bs .asn-bsz.on{border-color:#323E4E;box-shadow:inset 0 0 0 1px #323E4E;} .asn-bs .asn-bsz small{color:#6B7079;font-size:12.5px;} .asn-bs > small{color:#6B7079;font-size:12.5px;}
.asn-ol{margin:4px 0 0;padding-left:20px;font-size:14px;line-height:1.5;}`;
  let nfCss = false; const nfcss = () => { css(); if(nfCss) return; nfCss = true; const s = document.createElement('style'); s.textContent = NF_CSS; document.head.appendChild(s); };
  const lv95 = (lat, lon) => { const p = (lat * 3600 - 169028.66) / 10000, l = (lon * 3600 - 26782.5) / 10000;
    const e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l * l * l;
    const n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p * p * p;
    const f = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'"); return `${f(e)} / ${f(n)}`; };
  const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const telL = t => 'tel:' + String(t).replace(/[^\d+]/g, '');
  function knopf(el, onclick){ if(!el) return; nfcss(); const w = KG.pfade && KG.pfade.warn ? ic('warn', 20) : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.5"/></svg>';
    el.innerHTML = `<button type="button" class="asn-b">${w}Notfall</button>`; el.firstElementChild.onclick = onclick; }
  // Einstellung «notfall» (Firmennummern, Erste Hilfe, Spitäler, SUVA-Link) – Planer › Sicherheit › Notfallkarte
  async function einstellung(sb){ const { data: e } = await sb.from('app_einstellung').select('wert').eq('schluessel', 'notfall').maybeSingle(); try { return JSON.parse(e?.wert || '{}'); } catch(_){ return {}; } }
  // Orte der heutigen Einsätze der angemeldeten Person (bei Mithilfe der Ort der Person, bei der ich helfe)
  async function orteHeute(sb){
    const { data: { session } } = await sb.auth.getSession(); if(!session) return [];
    const { data: pp } = await sb.from('planer_person').select('id').eq('benutzer_id', session.user.id).eq('aktiv', true); const P = (pp || []).map(p => p.id); if(!P.length) return [];
    const h = new Date(); h.setHours(0, 0, 0, 0); const m = new Date(h); m.setDate(m.getDate() + 1);
    const f = 'id,person_id,mit_person_id,art,beginn,ende,kunde_id';
    const E = ((await sb.from('planer_einsatz').select(f).in('person_id', P).neq('art', 'absenz').lt('beginn', m.toISOString()).gt('ende', h.toISOString())).data || []);
    const mit = [...new Set(E.filter(x => x.art === 'hilfe' && x.mit_person_id).map(x => x.mit_person_id))];
    const H = mit.length ? ((await sb.from('planer_einsatz').select(f + ',person:person_id(name)').in('person_id', mit).in('art', ['baustelle', 'termin']).lt('beginn', m.toISOString()).gt('ende', h.toISOString())).data || []) : [];
    const Z = E.map(x => x.art === 'hilfe' ? H.find(y => y.person_id === x.mit_person_id) : x).filter(x => x && x.kunde_id);
    const ids = [...new Set(Z.map(x => x.kunde_id))]; if(!ids.length) return [];
    const K = {}; ((await (await KG.kundeLesen(sb)).select('id,name,firma,strasse,plz,ort,geo_lat,geo_lon').in('id', ids)).data || []).forEach(k => K[k.id] = k);
    const L = []; ids.forEach(id => { const k = K[id]; if(!k) return; const adr = [k.strasse, [k.plz, k.ort].filter(Boolean).join(' ')].filter(Boolean).join(', ');
      if(!L.some(o => o.adr === adr)) L.push({ name: k.name || k.firma || '', adr, lat: k.geo_lat != null ? +k.geo_lat : null, lon: k.geo_lon != null ? +k.geo_lon : null }); });
    return L; }
  // Warndreieck im dunklen Kopf (Handy-Start) → Seite Sicherheit
  function kopfKnopf(el){ if(!el) return; nfcss(); el.innerHTML = `<a class="asn-kk" href="sicherheit-live-v1.html" aria-label="Notfall und Sicherheit" title="Notfall und Sicherheit"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HELM}</svg></a>`; }
  const HELM = '<path d="M4 10a8 7 0 0 1 16 0"/><rect x="1" y="10" width="22" height="2" rx="1"/><path d="M12 3.3v6.7"/><rect x="3" y="14" width="7" height="5.5" rx="2.75"/><rect x="14" y="14" width="7" height="5.5" rx="2.75"/><path d="M10 16.75h4"/>';   // wie Tool-Icon Sicherheit (kg-stil TI.sich)
  // notfall(sb, orte)      = Fenster über der Seite
  // notfall(sb, orte, el)  = direkt in ein Element (Seite Sicherheit), ohne Schliessen
  async function notfall(sb, orte, el){
    nfcss(); orte = (orte || []).filter(o => o && (o.adr || o.lat));
    const E = await einstellung(sb);
    // Standort (2026-12-15): zuerst immer der Handy-Standort (auch unterwegs richtig), die heutige Baustelle als zweite Wahl
    let wahl = -1, ov = null; const gps = { st: 'suche' };   // wahl -1 = Handy-Standort, sonst Index in orte
    if(!el){ ov = document.createElement('div'); ov.className = 'asq-ov';
      ov.innerHTML = '<div class="asq-sh" role="dialog" aria-modal="true" aria-label="Notfall"></div>'; document.body.appendChild(ov); ov.onclick = ev => { if(ev.target === ov) zu(); }; }
    const sh = el || ov.querySelector('.asq-sh'), zu = () => ov && ov.remove();
    const suchen = () => { if(!navigator.geolocation){ gps.st = 'aus'; return zeichne(); } gps.st = 'suche'; zeichne();
      navigator.geolocation.getCurrentPosition(p => { Object.assign(gps, { st: 'ok', lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }); zeichne(); },
        e => { gps.st = e && e.code === 1 ? 'verweigert' : 'fehler'; if(wahl === -1 && orte.length) wahl = 0; zeichne(); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 }); };
    const zeichne = () => {
      const o = wahl === -1 ? (gps.st === 'ok' ? { name: 'Mein Standort', lat: gps.lat, lon: gps.lon } : null) : orte[wahl], geo = o && o.lat != null && o.lon != null;
      const sp = geo ? (E.spitaeler || []).filter(s => s.lat).map(s => ({ ...s, d: km(o.lat, o.lon, s.lat, s.lon) })).sort((a, b) => a.d - b.d).slice(0, 2) : [];
      const koord = x => `<span>Koordinaten (LV95): <b>${lv95(x.lat, x.lon)}</b></span><small>GPS ${x.lat.toFixed(5)}, ${x.lon.toFixed(5)}</small>`;
      const gpsHtml = gps.st === 'ok' ? `<b style="font-size:16px">Mein Standort</b>${koord(gps)}<small>Genauigkeit ± ${Math.max(1, Math.round(gps.acc || 0))} m</small><button type="button" class="asn-lk" data-gps>Neu bestimmen</button>`
        : gps.st === 'suche' ? '<span>Standort wird bestimmt …</span>'
        : `<span><b>Standort nicht verfügbar.</b> ${gps.st === 'verweigert' ? 'Bitte den Standort im Handy für diese Seite freigeben.' : 'Kein GPS-Empfang. Draussen nochmals versuchen.'}</span><button type="button" class="asn-lk" data-gps>Nochmals versuchen</button>`;
      sh.innerHTML = `<div class="asq-kopf"><h2>Notfall<small>Ruhe bewahren · zuerst Notruf, dann Büro</small></h2>${el ? '' : `<button type="button" class="asq-x" data-zu aria-label="Schliessen">${ic('x', 16)}</button>`}</div>
        <div class="asn-grid"><a class="asn-n rot" href="tel:144"><b>144</b><span>Sanität</span></a><a class="asn-n rot" href="tel:1414"><b>1414</b><span>Rega</span></a>
          <a class="asn-n" href="tel:118"><b>118</b><span>Feuerwehr</span></a><a class="asn-n" href="tel:117"><b>117</b><span>Polizei</span></a>
          <a class="asn-n" href="tel:145"><b>145</b><span>Vergiftung</span></a><a class="asn-n" href="tel:112"><b>112</b><span>Euronotruf</span></a></div>
        <div class="asn-k${wahl === -1 ? '' : ' asn-aus'}"${wahl === -1 ? '' : ' data-o="-1" role="button" tabindex="0"'}><span class="t">Standort für den Anruf</span>${gpsHtml}</div>
        ${orte.length ? `<div class="asn-k asn-bs"><span class="t">Heutige Baustelle${orte.length > 1 ? 'n' : ''}</span>${orte.map((x, i) => `<button type="button" class="asn-bsz${i === wahl ? ' on' : ''}" data-o="${i}"><b>${esc(x.name || x.adr)}</b><small>${esc(x.adr || '')}</small>${i === wahl && x.lat != null ? koord(x) : ''}</button>`).join('')}
          <small>${wahl === -1 ? 'Antippen, wenn der Unfall auf der Baustelle ist und du von woanders anrufst.' : 'Gewählt: Baustelle. Oben antippen für den Handy-Standort.'}</small></div>` : ''}
        ${sp.length ? `<div class="asn-k"><span class="t">Nächste Spitäler mit Notfall${wahl === -1 ? '' : ' (zur Baustelle)'}</span>${sp.map(s => `<div class="asn-r"><div><b>${esc(s.name)}</b><br><small>${esc(s.adr || '')} · ca. ${s.d < 10 ? s.d.toFixed(1) : Math.round(s.d)} km Luftlinie</small></div><a class="asn-go" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.adr || (s.lat + ',' + s.lon))}" target="_blank" rel="noopener">Route</a></div>`).join('')}</div>` : ''}
        ${geo ? `<a class="asn-lk" href="https://www.google.com/maps/search/Spital+Notfall/@${o.lat},${o.lon},12z" target="_blank" rel="noopener">Weitere Notfallstationen in Google Maps</a>` : ''}
        ${(E.nummern || []).length ? `<div class="asn-k"><span class="t">Knechtgarten Notfallnummern</span>${E.nummern.map(n => `<div class="asn-tel"><span>${esc(n.name)}</span><a href="${telL(n.tel)}">${esc(n.tel)}</a></div>`).join('')}</div>` : ''}
        ${E.erste_hilfe ? `<div class="asn-k"><span class="t">Erste-Hilfe-Material</span><span>${esc(E.erste_hilfe)}</span></div>` : ''}
        <div class="asn-k"><span class="t">Was tun</span><ol class="asn-ol"><li>Schauen: Gefahr für mich und andere? Unfallstelle sichern, Maschinen abstellen.</li><li>Alarmieren: 144 – wer, was, wo, wann, wie viele Verletzte.</li><li>Erste Hilfe leisten, bei der verletzten Person bleiben.</li><li>Büro informieren.</li></ol></div>`;
      const zb = sh.querySelector('[data-zu]'); if(zb) zb.onclick = zu;
      sh.querySelectorAll('[data-o]').forEach(b => b.onclick = ev => { if(ev.target.closest('[data-gps]')) return; wahl = +b.dataset.o; zeichne(); });
      sh.querySelectorAll('[data-gps]').forEach(b => b.onclick = ev => { ev.stopPropagation(); wahl = -1; suchen(); });
    };
    suchen();
  }
  KG.sicherheit = { balken, quittieren, knopf, kopfKnopf, notfall, orteHeute, einstellung, lv95 };
})();
