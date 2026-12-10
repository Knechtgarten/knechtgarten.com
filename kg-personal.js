/* Knechtgarten · Personal-Bausteine für Kontakte › Mitarbeitende (2026-12-10)
   KG.kleiderFenster(benutzerId, name, onZu)  – Fenster «Kleider & Material»: Ausgaben pro Datum (Tabelle ma_ausgabe), Total unten
   KG.kleiderInfo(el, benutzerId)             – Kurzinfo in der Kachel Kleider («Zuletzt … · total …»)
   KG.schluesselZeigen(el, benutzerId)        – Schlüssel-Liste in der Kachel Personal (Tabelle ma_schluessel), Bestätigung kommt vom Handy
   KG.AUSGABE_ARTIKEL                         – Spalten der Ausgabe */
(function(){
  'use strict';
  const KG = window.KG = window.KG || {};
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ic = (n, s) => (KG.icon ? KG.icon(n, s || 14) : '');
  const sb = () => KG._sb || (window.supabase && window.supabase.createClient && (KG._sb = window.supabase.createClient('https://oalapdxinqlnzwxhyuzy.supabase.co', 'sb_publishable_DoeD4uEnwemmnFu4AxE9uw_5lmQYc5P')));
  const PW = 'autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"';
  const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dat = s => s ? `${+s.slice(8, 10)}.${+s.slice(5, 7)}.${s.slice(0, 4)}` : '';
  const ART = KG.AUSGABE_ARTIKEL = [['tshirt', 'T-Shirt'], ['pullover', 'Pullover'], ['jacke', 'Jacke'], ['hose', 'Hose'], ['schuhe', 'Schuhe'], ['handschuhe', 'Handschuhe'], ['baumschere', 'Baumschere'], ['saege', 'Säge']];

  function stil(){ if(document.getElementById('kgPsStil')) return; const st = document.createElement('style'); st.id = 'kgPsStil';
    st.textContent = `#kgPs{position:fixed;inset:0;z-index:1200;background:rgba(35,43,53,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 1.5vw;overflow:auto;color:#323E4E}
#kgPs .ps-w{background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(35,43,53,.25);width:min(1180px,97vw);box-sizing:border-box;padding:14px 22px 18px;display:flex;flex-direction:column;gap:12px;position:relative}
#kgPs .ps-kopf{display:flex;align-items:center;gap:12px;border-bottom:1px solid #DDE2E8;padding-bottom:10px}
#kgPs h2{margin:0;font-size:19px;font-weight:600}
#kgPs table{border-collapse:collapse;width:100%}
#kgPs th{font-size:10.5px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:.04em;text-align:right;padding:6px 6px;border-bottom:1px solid #DDE2E8;background:#F5F7F9;white-space:nowrap}
#kgPs th:first-child,#kgPs th.l{text-align:left}
#kgPs td{padding:3px 6px;border-bottom:1px solid #EEF1F4;font-size:13px;text-align:right}
#kgPs td:first-child,#kgPs td.l{text-align:left}
#kgPs input{font:inherit;font-size:13px;border:1px solid transparent;border-radius:5px;padding:4px 6px;background:transparent;color:#323E4E;box-sizing:border-box}
#kgPs input:hover{border-color:#DDE2E8} #kgPs input:focus{border-color:#8B9097;background:#fff;outline:none}
#kgPs input.n{width:56px;text-align:right} #kgPs input.d{width:140px} #kgPs input.t{width:100%}
#kgPs tr.tot td{font-weight:700;border-top:2px solid #323E4E;border-bottom:none;padding:7px 12px}
#kgPs tr.tot td:first-child{padding-left:12px}
#kgPs .ps-leer{color:#8B9097;font-size:13px;padding:14px 4px}
#kgPs .ps-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#323E4E;color:#fff;padding:9px 16px;border-radius:8px;font-size:13px;z-index:9}
#kgPs .ps-toast.err{background:#B0452F}
.ps-mod{position:fixed;inset:0;background:rgba(35,43,53,.35);display:flex;align-items:center;justify-content:center;z-index:1300}
.ps-modin{background:#fff;border-radius:12px;box-shadow:0 12px 40px rgba(35,43,53,.3);padding:18px 22px;width:min(460px,94vw)}
.ps-schl{display:flex;flex-direction:column;gap:4px;margin-top:4px}
.ps-schl .ps-z{display:grid;grid-template-columns:minmax(0,1fr) 118px 118px auto 24px;gap:6px;align-items:center}
.ps-schl .ps-h{font-size:11px;color:#8B9097}
.ps-schl input{font:inherit;font-size:13px;padding:5px 7px;border:1px solid #DDE2E8;border-radius:6px;min-width:0;box-sizing:border-box;width:100%}
.ps-chip{font-size:11px;font-weight:600;border-radius:9px;padding:2px 8px;white-space:nowrap}
.ps-chip.ok{background:#E4F1E7;color:#2F6B3E} .ps-chip.wart{background:#D6E7F4;color:#323E4E} .ps-chip.grau{background:#F5F7F9;color:#8B9097}`;
    document.head.appendChild(st); }

  // ---------- Kleider & Material ----------
  let K = null;
  function toast(t, err){ const d = document.createElement('div'); d.className = 'ps-toast' + (err ? ' err' : ''); d.textContent = t; document.getElementById('kgPs')?.appendChild(d); setTimeout(() => d.remove(), err ? 5000 : 2200); }
  function frage(text, ok){ return new Promise(res => { stil(); const d = document.getElementById('kgPs') || document.body; const m = document.createElement('div'); m.className = 'ps-mod';
    m.innerHTML = `<div class="ps-modin"><div style="font-size:14px;margin-bottom:16px">${esc(text)}</div><div style="display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="btn btn-ghost" data-f="0">Abbrechen</button><button type="button" class="btn btn-primary" data-f="1" style="background:#B0452F;border-color:#B0452F">${esc(ok)}</button></div></div>`;
    m.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if(b || e.target === m){ m.remove(); res(!!b && b.dataset.f === '1'); } }); d.appendChild(m); }); }
  const zahl = v => { const n = parseInt(String(v || '').trim(), 10); return isNaN(n) || n <= 0 ? null : n; };

  async function kLaden(){ const { data, error } = await sb().from('ma_ausgabe').select('*').eq('benutzer_id', K.id).order('datum', { ascending: false }).order('erstellt_am', { ascending: false });
    if(error) throw error; K.rows = data || []; }
  function kZeichnen(){ const d = document.getElementById('kgPs'); if(!d || !K) return; const tot = {};
    K.rows.forEach(r => ART.forEach(([k]) => { tot[k] = (tot[k] || 0) + (+(r.mengen || {})[k] || 0); }));
    const zeile = r => `<tr class="kg-zeile" data-psid="${r.id}"><td><input type="date" class="d" data-psf="datum" value="${esc(r.datum)}" ${PW}></td>`
      + ART.map(([k]) => `<td><input class="n" inputmode="numeric" data-psf="${k}" value="${(r.mengen || {})[k] || ''}" ${PW}></td>`).join('')
      + `<td class="l"><input class="t" data-psf="notiz" value="${esc(r.notiz || '')}" placeholder="z. B. Lehrbeginn" ${PW}></td>
        <td style="width:34px"><button type="button" class="kg-ibtn danger kg-hover" data-psweg="${r.id}" title="Zeile löschen" aria-label="Zeile löschen">${ic('trash', 13)}</button></td></tr>`;
    d.querySelector('.ps-inh').innerHTML = `<table><thead><tr><th style="width:150px">Datum</th>${ART.map(([, l]) => `<th style="width:76px">${l}</th>`).join('')}<th class="l">Notiz</th><th style="width:34px"></th></tr></thead>
      <tbody>${K.rows.map(zeile).join('') || `<tr><td colspan="${ART.length + 3}" class="ps-leer">Noch nichts abgegeben.</td></tr>`}</tbody>
      ${K.rows.length ? `<tfoot><tr class="tot"><td>Total</td>${ART.map(([k]) => `<td>${tot[k] || ''}</td>`).join('')}<td></td><td></td></tr></tfoot>` : ''}</table>
      <div><button type="button" class="btn btn-ghost" data-psneu>+ Ausgabe</button></div>`; }
  async function kSpeichern(el){ const tr = el.closest('[data-psid]'), r = K.rows.find(x => x.id === tr.dataset.psid); if(!r) return; const f = el.dataset.psf; let p;
    if(f === 'datum'){ if(!el.value) return kZeichnen(); p = { datum: el.value }; }
    else if(f === 'notiz') p = { notiz: el.value.trim() || null };
    else { const m = { ...(r.mengen || {}) }, n = zahl(el.value); if(el.value.trim() && n === null){ toast('Bitte eine Anzahl eingeben.', true); el.value = m[f] || ''; return; } if(n) m[f] = n; else delete m[f]; p = { mengen: m }; }
    const { error } = await sb().from('ma_ausgabe').update(p).eq('id', r.id); if(error) return toast(error.message, true);
    Object.assign(r, p); K.dirty = true; if(f === 'datum'){ await kLaden(); } kZeichnen(); }
  function kZu(){ document.getElementById('kgPs')?.remove(); document.removeEventListener('keydown', kTaste, true); const k = K; K = null; if(k && k.onZu) k.onZu(k.dirty); }
  function kTaste(e){ if(e.key === 'Escape' && !document.querySelector('#kgPs .ps-mod')){ e.preventDefault(); kZu(); } }
  KG.kleiderFenster = async (id, name, onZu) => { stil(); document.getElementById('kgPs')?.remove(); K = { id, onZu, rows: [], dirty: false };
    const d = document.createElement('div'); d.id = 'kgPs';
    d.innerHTML = `<div class="ps-w"><div class="ps-kopf"><h2>Kleider &amp; Material · ${esc(name || '')}</h2><span style="flex:1"></span>
      <button type="button" class="kg-ibtn" data-pszu title="Schliessen" aria-label="Schliessen">${ic('x', 14)}</button></div><div class="ps-inh"><div class="ps-leer">Lädt …</div></div></div>`;
    document.body.appendChild(d); document.addEventListener('keydown', kTaste, true);
    d.addEventListener('mousedown', e => { if(e.target === d) kZu(); });
    d.addEventListener('click', async e => { if(e.target.closest('[data-pszu]')) return kZu();
      if(e.target.closest('[data-psneu]')){ const { error } = await sb().from('ma_ausgabe').insert({ benutzer_id: K.id, datum: heute() }); if(error) return toast(error.message, true);
        K.dirty = true; await kLaden(); kZeichnen(); d.querySelector('[data-psid] input.n')?.focus(); return; }
      const w = e.target.closest('[data-psweg]'); if(w){ const r = K.rows.find(x => x.id === w.dataset.psweg); if(!r || !await frage(`Ausgabe vom ${dat(r.datum)} löschen?`, 'Löschen')) return;
        const { error } = await sb().from('ma_ausgabe').delete().eq('id', r.id); if(error) return toast(error.message, true); K.dirty = true; await kLaden(); kZeichnen(); } });
    d.addEventListener('change', e => { if(e.target.dataset && e.target.dataset.psf) kSpeichern(e.target); });
    try { await kLaden(); kZeichnen(); } catch(err){ d.querySelector('.ps-inh').innerHTML = `<div class="ps-leer">Fehler: ${esc(err.message || err)}</div>`; } };

  KG.kleiderInfo = async (el, id) => { if(!el) return; const { data } = await sb().from('ma_ausgabe').select('datum,mengen').eq('benutzer_id', id).order('datum', { ascending: false });
    const rows = data || []; if(!rows.length){ el.innerHTML = '<span class="kkleer">Noch keine Ausgabe erfasst.</span>'; return; }
    const tot = {}; rows.forEach(r => ART.forEach(([k]) => { tot[k] = (tot[k] || 0) + (+(r.mengen || {})[k] || 0); }));
    const t = ART.filter(([k]) => tot[k]).map(([k, l]) => `${tot[k]} ${l}`).join(', ');
    el.innerHTML = `Zuletzt <b>${dat(rows[0].datum)}</b>${t ? ' · total ' + esc(t) : ''}`; };

  // ---------- Schlüssel ----------
  KG.schluesselZeigen = async (el, id) => { if(!el) return; stil();
    const { data, error } = await sb().from('ma_schluessel').select('*').eq('benutzer_id', id).order('erhalten').order('erstellt_am');
    if(error){ el.innerHTML = `<span class="kkleer">Schlüssel: ${esc(error.message)}</span>`; return; }
    const rows = data || [], chip = r => r.zurueck ? '<span class="ps-chip grau">zurück</span>' : r.ma_am ? `<span class="ps-chip ok" title="Bestätigt von ${esc(r.ma_name || '')} am ${dat(String(r.ma_am).slice(0, 10))}">bestätigt</span>` : '<span class="ps-chip wart" title="Erscheint beim nächsten Öffnen des Zeit-Tools auf dem Handy">wartet</span>';
    el.innerHTML = `<span class="lbl">Schlüssel</span><div class="ps-schl">${rows.length ? '<div class="ps-z ps-h"><span>Bezeichnung</span><span>Erhalten</span><span>Zurück</span><span></span><span></span></div>' : ''}
      ${rows.map(r => `<div class="ps-z kg-zeile" data-sid="${r.id}"><input data-sf="bezeichnung" value="${esc(r.bezeichnung)}" placeholder="z. B. 12 – Werkhof" ${PW}><input type="date" data-sf="erhalten" value="${esc(r.erhalten || '')}" ${PW}><input type="date" data-sf="zurueck" value="${esc(r.zurueck || '')}" ${PW}>${chip(r)}
        <button type="button" class="kg-ibtn danger kg-hover" data-sweg="${r.id}" title="Schlüssel löschen" aria-label="Schlüssel löschen">${ic('trash', 13)}</button></div>`).join('')}
      <div><button type="button" class="kklink" data-sneu>+ Schlüssel</button></div></div>`;
    const neu = () => KG.schluesselZeigen(el, id), meld = (t, err) => (window.showToast ? window.showToast(t, err) : (err && alert(t)));
    el.querySelector('[data-sneu]').onclick = async () => { const { error } = await sb().from('ma_schluessel').insert({ benutzer_id: id, bezeichnung: '' }); if(error) return meld(error.message, true); await neu(); el.querySelector('.ps-z:last-of-type input[data-sf="bezeichnung"]')?.focus(); };
    el.querySelectorAll('[data-sf]').forEach(i => i.addEventListener('change', async () => { const sid = i.closest('[data-sid]').dataset.sid, f = i.dataset.sf;
      const { error } = await sb().from('ma_schluessel').update({ [f]: f === 'bezeichnung' ? i.value.trim() : (i.value || null) }).eq('id', sid); if(error) return meld(error.message, true); meld('Gespeichert.'); neu(); }));
    el.querySelectorAll('[data-sweg]').forEach(b => b.addEventListener('click', async () => { const r = rows.find(x => x.id === b.dataset.sweg);
      if(!await frage(`Schlüssel «${r.bezeichnung || 'ohne Bezeichnung'}» löschen? Wenn er zurückgegeben wurde, besser «Zurück» ausfüllen.`, 'Löschen')) return;
      const { error } = await sb().from('ma_schluessel').delete().eq('id', r.id); if(error) return meld(error.message, true); neu(); })); };
})();
